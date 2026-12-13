import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { FiArrowDown, FiArrowUp, FiTrash2 } from "react-icons/fi";
import type { DragEvent } from "react";
import NumberField from "@shared/ui/NumberField";
import {
  buttonClass,
  iconButtonClass,
  sectionLabelClass,
} from "@shared/ui/buttonStyles";
import {
  fieldLabelClass,
  inputClass,
  smallButtonClass,
} from "@shared/ui/fieldStyles";
import {
  ROUTINE_BEATS_MAX,
  ROUTINE_BEATS_MIN,
  ROUTINE_BPM_MAX,
  ROUTINE_BPM_MIN,
} from "@features/training/model/routineLimits";
import { ROUTINE_TIME_SIGNATURES } from "@features/training/model/routineTimeSignatures";
import { optionsWithFallback } from "@features/training/model/routineOptions";
import {
  formatDuration,
  stepSeconds,
} from "@features/training/model/routineDuration";
import type { RoutineScaleBlock as RoutineScaleBlockModel } from "@features/training/model/routine";
import { blockTone } from "@features/training/model/routineBlockTones";
import type { ScaleBlockMoveDirection } from "@features/training/hooks/useRoutineDraft";

export interface RoutineScaleBlockProps {
  step: RoutineScaleBlockModel;
  index: number;
  stepCount: number;
  isExpanded: boolean;
  onToggle: (id: string) => void;
  scaleLabelOptions: string[];
  rootPcOptions: number[];
  rootLabel: (pc: number) => string;
  onMove: (id: string, direction: ScaleBlockMoveDirection) => void;
  onRemove: (id: string) => void;
  onUpdate: (
    id: string,
    patch: Partial<Omit<RoutineScaleBlockModel, "id">>,
  ) => void;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  onDropAt: (index: number) => void;
}

const smallIconButton = clsx(
  iconButtonClass,
  "disabled:cursor-not-allowed disabled:opacity-40 tablet:size-9",
);

const GRIP = "⋮⋮";

const monoCellClass =
  "hidden font-mono text-[12.5px] leading-[normal] font-medium tablet:inline";

// One scale step: a summary row (drag to reorder) and an inline editor.
export default function RoutineScaleBlock({
  step,
  index,
  stepCount,
  isExpanded,
  onToggle,
  scaleLabelOptions,
  rootPcOptions,
  rootLabel,
  onMove,
  onRemove,
  onUpdate,
  onDragStart,
  onDragEnd,
  onDropAt,
}: RoutineScaleBlockProps) {
  const { t } = useTranslation();
  const number = index + 1;
  const editorId = `routine-block-editor-${step.id}`;
  const title = `${rootLabel(step.rootPc)} ${step.scaleLabel || t("training.noScale")}`;
  const seconds = stepSeconds(step);

  const handleDragStart = (event: DragEvent<HTMLSpanElement>) => {
    const row = event.currentTarget.closest("li");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", step.id);
    if (row) event.dataTransfer.setDragImage(row, 16, 16);
    onDragStart(step.id);
  };

  return (
    <li
      className="rounded-[10px] border border-line-soft bg-raised"
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
      }}
      onDrop={(event) => {
        event.preventDefault();
        onDropAt(index);
      }}
    >
      <div className="grid grid-cols-[30px_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-1 px-3 py-2.5 tablet:grid-cols-[28px_30px_minmax(0,1fr)_90px_90px_70px_80px]">
        <span
          aria-hidden="true"
          draggable
          onDragStart={handleDragStart}
          onDragEnd={onDragEnd}
          title={t("training.dragToReorder")}
          className="hidden cursor-grab text-base leading-[normal] text-dim select-none active:cursor-grabbing tablet:inline"
        >
          {GRIP}
        </span>
        <span
          className={clsx(
            "grid size-[26px] place-items-center rounded-[7px] font-mono text-[12px] font-bold text-on-root",
            blockTone(index),
          )}
          aria-hidden="true"
        >
          {number}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <b className="truncate text-[13.5px] leading-[normal] font-bold text-fg">
            <span className="sr-only">{t("training.block", { number })}: </span>
            {title}
          </b>
          <span className="text-[11.5px] leading-[normal] text-muted">
            {seconds < 60
              ? t("training.seconds", { value: Math.round(seconds) })
              : formatDuration(seconds)}
            <span className="tablet:hidden">
              {" · "}
              {t("training.beatCount", { count: step.beats })} ·{" "}
              {t("training.bpmValue", { bpm: step.bpm })} · {step.timeSig}
            </span>
          </span>
        </span>
        <span className={clsx(monoCellClass, "text-fg")}>
          {t("training.beatCount", { count: step.beats })}
        </span>
        <span className={clsx(monoCellClass, "text-fg")}>
          {t("training.bpmValue", { bpm: step.bpm })}
        </span>
        <span className={clsx(monoCellClass, "text-muted")}>
          {step.timeSig}
        </span>
        <button
          type="button"
          className={clsx(
            smallButtonClass,
            "px-3! tablet:w-full tablet:px-0!",
            isExpanded &&
              "border-transparent! bg-root! font-semibold text-on-root! hover:bg-root/85!",
          )}
          aria-expanded={isExpanded}
          aria-controls={editorId}
          aria-label={t("training.editAria", { number })}
          onClick={() => onToggle(step.id)}
        >
          {isExpanded ? t("training.done") : t("training.edit")}
        </button>
      </div>

      {isExpanded ? (
        <div
          id={editorId}
          className="grid gap-3 border-t border-line-soft px-3 py-3 phone:grid-cols-2 tablet:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]"
        >
          <label className={fieldLabelClass}>
            {t("training.scale")}
            <select
              value={step.scaleLabel}
              onChange={(event) =>
                onUpdate(step.id, { scaleLabel: event.target.value })
              }
              className={inputClass}
            >
              <option value="">{t("training.chooseScale")}</option>
              {optionsWithFallback(scaleLabelOptions, step.scaleLabel).map(
                (label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ),
              )}
            </select>
          </label>
          <label className={fieldLabelClass}>
            {t("training.root")}
            <select
              value={step.rootPc}
              onChange={(event) =>
                onUpdate(step.id, { rootPc: Number(event.target.value) })
              }
              className={inputClass}
            >
              {rootPcOptions.map((pc) => (
                <option key={pc} value={pc}>
                  {rootLabel(pc)}
                </option>
              ))}
            </select>
          </label>
          <NumberField
            id={`routine-step-beats-${step.id}`}
            label={t("training.beats")}
            value={step.beats}
            min={ROUTINE_BEATS_MIN}
            max={ROUTINE_BEATS_MAX}
            onSubmit={(value) => onUpdate(step.id, { beats: value })}
          />
          <NumberField
            id={`routine-step-bpm-${step.id}`}
            label={t("training.tempo")}
            value={step.bpm}
            min={ROUTINE_BPM_MIN}
            max={ROUTINE_BPM_MAX}
            onSubmit={(value) => onUpdate(step.id, { bpm: value })}
          />
          <label className={fieldLabelClass}>
            {t("training.timeSignature")}
            <select
              value={step.timeSig}
              onChange={(event) =>
                onUpdate(step.id, { timeSig: event.target.value })
              }
              className={inputClass}
            >
              {ROUTINE_TIME_SIGNATURES.map((sig) => (
                <option key={sig} value={sig}>
                  {sig}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-center gap-1 phone:col-span-2 tablet:col-span-5">
            <span className={clsx(sectionLabelClass, "mr-auto")}>
              {t("training.block", { number })}
            </span>
            <button
              type="button"
              className={smallIconButton}
              onClick={() => onMove(step.id, "up")}
              disabled={index === 0}
              aria-label={t("training.moveUpAria", { number })}
              title={t("training.moveUp")}
            >
              <FiArrowUp aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              className={smallIconButton}
              onClick={() => onMove(step.id, "down")}
              disabled={index === stepCount - 1}
              aria-label={t("training.moveDownAria", { number })}
              title={t("training.moveDown")}
            >
              <FiArrowDown aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              className={buttonClass("dangerGhost")}
              onClick={() => onRemove(step.id)}
              aria-label={t("training.removeAria", { number })}
            >
              <FiTrash2 aria-hidden="true" className="size-4" />
              {t("training.remove")}
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}
