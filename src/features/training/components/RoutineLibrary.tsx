import { useState } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { FiEdit2, FiPlay, FiSquare } from "react-icons/fi";
import { buttonClass, FOCUS_RING } from "@shared/ui/buttonStyles";
import {
  addButtonClass,
  inputClass,
  overlineClass,
} from "@shared/ui/fieldStyles";
import type { Routine } from "@features/training/model/routine";
import {
  formatDuration,
  routineSeconds,
} from "@features/training/model/routineDuration";

export interface RoutineLibraryProps {
  routines: Routine[];
  activeId: string;
  isRoutinePlaying: boolean;
  playingRoutine: Routine | null;
  onNewRoutine: () => void;
  onStop: () => void;
  onPlay: (routine: Routine) => void;
  onLoad: (routine: Routine) => void;
  onRename: (id: string, name: string) => void;
}

const rowIconClass = clsx(
  "inline-grid size-11 shrink-0 cursor-pointer place-items-center rounded-control border-0 bg-transparent text-muted transition-colors hover:bg-fg/8 hover:text-fg disabled:cursor-not-allowed disabled:opacity-40 tablet:size-8 tablet:enabled:opacity-0 tablet:group-focus-within:enabled:opacity-100 tablet:group-hover:enabled:opacity-100",
  FOCUS_RING,
);

// "My routines": pick one to edit it; play or rename in place.
export default function RoutineLibrary({
  routines,
  activeId,
  isRoutinePlaying,
  playingRoutine,
  onNewRoutine,
  onStop,
  onPlay,
  onLoad,
  onRename,
}: RoutineLibraryProps) {
  const { t } = useTranslation();
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const startRename = (routine: Routine) => {
    setRenamingId(routine.id);
    setRenameValue(routine.name || "");
  };

  const commitRename = (id: string) => {
    onRename(id, renameValue.trim() || t("training.untitled"));
    setRenamingId(null);
  };

  return (
    <nav
      aria-label={t("training.library")}
      className="flex flex-col gap-1 border-b border-line-soft p-3.5 desk:overflow-y-auto desk:border-r desk:border-b-0"
    >
      <h3 className={clsx(overlineClass, "px-2 pt-1 pb-2")}>
        {t("training.library")}
      </h3>
      {isRoutinePlaying ? (
        <div className="mb-2 flex flex-wrap items-center gap-2 rounded-control bg-root/10 px-2.5 py-2 text-body text-fg">
          <span className="min-w-0 flex-1">
            {t("training.currentlyPlaying", {
              name: playingRoutine?.name || t("training.untitled"),
            })}
          </span>
          <button
            type="button"
            className={buttonClass("dangerGhost", "px-2.5")}
            onClick={onStop}
          >
            <FiSquare aria-hidden="true" className="size-3.5" />
            {t("training.stop")}
          </button>
        </div>
      ) : null}
      {routines.length ? (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {routines.map((routine) => {
            const name = routine.name || t("training.untitled");
            const isActive = routine.id === activeId;
            return (
              <li
                key={routine.id}
                className={clsx(
                  "group flex items-center rounded-control pr-1",
                  isActive ? "bg-accent-tint" : "hover:bg-fg/5",
                )}
              >
                {renamingId === routine.id ? (
                  <input
                    type="text"
                    value={renameValue}
                    aria-label={t("training.renameAria", { name })}
                    autoFocus
                    onChange={(event) => setRenameValue(event.target.value)}
                    onBlur={() => commitRename(routine.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") commitRename(routine.id);
                      if (event.key === "Escape") {
                        // Cancel the rename, not the whole modal
                        event.preventDefault();
                        setRenamingId(null);
                      }
                    }}
                    className={clsx(inputClass, "m-1")}
                  />
                ) : (
                  <button
                    type="button"
                    aria-current={isActive ? "true" : undefined}
                    onClick={() => onLoad(routine)}
                    className={clsx(
                      "flex min-h-11 min-w-0 flex-1 cursor-pointer flex-col items-start rounded-control border-0 bg-transparent p-2.5 text-left font-[inherit] leading-[normal]",
                      FOCUS_RING,
                    )}
                  >
                    <span
                      className={clsx(
                        "w-full truncate text-control",
                        isActive ? "font-semibold text-note-text" : "text-fg",
                      )}
                    >
                      {name}
                    </span>
                    <span
                      className={clsx(
                        "text-[11.5px]",
                        isActive ? "text-accent-soft" : "text-muted",
                      )}
                    >
                      {t("training.blockCount", {
                        count: routine.steps.length,
                      })}
                      {routine.steps.length
                        ? ` · ${t("training.approx", {
                            time: formatDuration(routineSeconds(routine)),
                          })}`
                        : ""}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  className={rowIconClass}
                  aria-label={t("training.renameAria", { name })}
                  title={t("training.rename")}
                  onClick={() => startRename(routine)}
                >
                  <FiEdit2 aria-hidden="true" className="size-3.5" />
                </button>
                <button
                  type="button"
                  className={rowIconClass}
                  aria-label={t("training.playAria", { name })}
                  title={t("training.playShort")}
                  disabled={isRoutinePlaying || routine.steps.length === 0}
                  onClick={() => onPlay(routine)}
                >
                  <FiPlay aria-hidden="true" className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 px-2 text-body text-muted">{t("training.empty")}</p>
      )}
      <button
        type="button"
        className={clsx(addButtonClass, "mt-2 w-full tablet:h-[38px]")}
        onClick={onNewRoutine}
      >
        <span aria-hidden="true">+</span>
        {t("training.newRoutine")}
      </button>
    </nav>
  );
}
