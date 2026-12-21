import { memo, useRef, type KeyboardEvent } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { FiMinimize, FiX } from "react-icons/fi";

import {
  stageButton,
  stageIconButton,
  stageIconButtonPressed,
  focusVisibleRing,
} from "@app/shell/stageStyles";
import { useShellStore } from "@app/shell/useShellStore";
import type { DisplayPrefs } from "@shared/config/appDefaults";
import { LABEL_MODES } from "@shared/config/labelModes";

type LabelMode = DisplayPrefs["show"];

export interface StageToolbarProps {
  show: LabelMode;
  setShow: (mode: LabelMode) => void;
  capoFret: number;
  onRemoveCapo: () => void;
  drawFrets: number;
  chordFinderActive: boolean;
  isFs: boolean;
  onToggleFs: () => void;
}

function LabelModeGroup({
  show,
  setShow,
}: Pick<StageToolbarProps, "show" | "setShow">) {
  const { t } = useTranslation();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const checkedIx = LABEL_MODES.findIndex((opt) => opt.value === show);
  const activeIx = Math.max(0, checkedIx);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    if (!step) return;
    event.preventDefault();
    const count = LABEL_MODES.length;
    const next = (activeIx + step + count) % count;
    setShow(LABEL_MODES[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={t("display.labels")}
      onKeyDown={onKeyDown}
      className="flex shrink-0 gap-0.5 rounded-[9px] border border-line-soft bg-raised p-[3px]"
    >
      {LABEL_MODES.map((opt, ix) => {
        const checked = ix === checkedIx;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              refs.current[ix] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={ix === activeIx ? 0 : -1}
            onClick={() => setShow(opt.value)}
            className={clsx(
              "h-7 cursor-pointer rounded-[7px] border-0 px-3 max-desk:px-2 font-sans text-body whitespace-nowrap transition-colors duration-200",
              focusVisibleRing,
              checked
                ? "bg-control-line font-semibold text-fg"
                : "bg-transparent text-muted hover:text-fg",
            )}
          >
            {t(opt.labelKey)}
          </button>
        );
      })}
    </div>
  );
}

function FullscreenIcon() {
  return (
    <svg
      className="size-[15px]"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );
}

function StageToolbar({
  show,
  setShow,
  capoFret,
  onRemoveCapo,
  drawFrets,
  chordFinderActive,
  isFs,
  onToggleFs,
}: StageToolbarProps) {
  const { t } = useTranslation();
  const openTool = useShellStore((state) => state.openTool);
  const fsLabel = isFs
    ? t("stageHud.exitFullscreen")
    : t("stageHud.enterFullscreen");

  return (
    <div
      role="group"
      aria-label={t("stage.toolbar")}
      // Phone: label modes live in the Display sheet; the board takes the room.
      className="flex shrink-0 flex-wrap items-center gap-2.5 max-tablet:hidden print:hidden"
    >
      <LabelModeGroup show={show} setShow={setShow} />

      {capoFret > 0 ? (
        <button
          type="button"
          className={stageButton}
          aria-label={t("stage.capoRemove", { fret: capoFret })}
          title={t("stage.capoRemove", { fret: capoFret })}
          onClick={onRemoveCapo}
        >
          {t("stage.capoAt", { fret: capoFret })}
          <FiX className="size-3.5 text-muted" aria-hidden="true" />
        </button>
      ) : (
        // Placed from the board's fret numbers; nothing to click here.
        <span
          className="inline-flex h-8 shrink-0 items-center px-1 text-body text-muted"
          title={t("stage.capoHint")}
        >
          {t("stage.capoOff")}
        </span>
      )}

      <button
        type="button"
        className={stageButton}
        title={t("stage.fretRangeTitle")}
        onClick={() => openTool("instrument")}
      >
        {t("stage.fretRange", { frets: drawFrets })}
      </button>

      <span className="flex-1" />

      <span
        className={clsx(
          "shrink-0 text-body text-muted",
          !chordFinderActive && "max-desk:sr-only",
        )}
        role="status"
      >
        {chordFinderActive ? t("stage.finderHint") : t("stage.rootHint")}
      </span>

      <button
        type="button"
        className={clsx(
          isFs ? stageIconButtonPressed : stageIconButton,
          "[@media(hover:none)_and_(pointer:coarse)]:hidden",
        )}
        aria-label={fsLabel}
        aria-pressed={isFs}
        title={fsLabel}
        onClick={onToggleFs}
      >
        {isFs ? (
          <FiMinimize className="size-[15px]" aria-hidden="true" />
        ) : (
          <FullscreenIcon />
        )}
      </button>
    </div>
  );
}

export default memo(StageToolbar);
