import clsx from "clsx";
import { useTranslation } from "react-i18next";

import { focusVisibleRing } from "@app/shell/stageStyles";
import {
  TOOL_IDS,
  TOOL_LABEL_KEYS,
  type ToolId,
} from "@app/shell/useShellStore";
import { useDialogStore } from "@shared/store/useDialogStore";

const TOOL_ICON_PATHS: Record<ToolId, string> = {
  instrument: "M3 7h18M3 12h18M3 17h18M7 4v16",
  scale:
    "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  chord: "M12 5a2 2 0 1 0 0 .1M12 12a2 2 0 1 0 0 .1M12 19a2 2 0 1 0 0 .1",
  practice: "M8 21h8l-2-17h-4zM12 14l5-8",
  display:
    "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  share: "M12 3v12M7 8l5-5 5 5M5 14v6h14v-6",
};

export interface ToolRailProps {
  activeTool: ToolId;
  onSelect: (tool: ToolId) => void;
  // Phone: the rail opens the inspector sheet instead of switching a column.
  isPhone?: boolean;
  sheetOpen?: boolean;
}

export default function ToolRail({
  activeTool,
  onSelect,
  isPhone = false,
  sheetOpen = false,
}: ToolRailProps) {
  const { t } = useTranslation();
  const showDialog = useDialogStore((state) => state.showDialog);

  return (
    <nav
      aria-label={t("shell.toolsLabel")}
      className="flex h-full items-center justify-around px-1 max-tablet:landscape:gap-1 tablet:gap-1 max-tablet:landscape:flex-col max-tablet:landscape:justify-center max-tablet:landscape:px-0 tablet:flex-col tablet:items-stretch tablet:justify-start tablet:px-1.5 tablet:py-2.5"
    >
      {TOOL_IDS.map((tool) => {
        const active = tool === activeTool;
        const highlighted = isPhone ? active && sheetOpen : active;
        return (
          <button
            key={tool}
            type="button"
            aria-pressed={isPhone ? undefined : active}
            aria-expanded={isPhone ? active && sheetOpen : undefined}
            aria-controls="tv-inspector"
            aria-label={isPhone ? t(TOOL_LABEL_KEYS[tool]) : undefined}
            title={isPhone ? t(TOOL_LABEL_KEYS[tool]) : undefined}
            data-tool={tool}
            data-active={active || undefined}
            onClick={() => onSelect(tool)}
            className={clsx(
              "flex h-11 min-w-11 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border-0 p-0 font-sans transition-colors duration-200 max-tablet:landscape:size-11 max-tablet:landscape:flex-none tablet:size-auto tablet:flex-none tablet:py-[9px]",
              focusVisibleRing,
              highlighted
                ? "bg-accent-tint text-accent-text"
                : "bg-transparent text-muted hover:bg-raised hover:text-fg",
            )}
          >
            <svg
              className="size-5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d={TOOL_ICON_PATHS[tool]} />
            </svg>
            <span className="text-xs font-medium max-tablet:landscape:sr-only">
              {t(TOOL_LABEL_KEYS[tool])}
            </span>
          </button>
        );
      })}
      <button
        type="button"
        aria-haspopup="dialog"
        aria-keyshortcuts="F1"
        title={t("hotkeys.dialog")}
        onClick={() => showDialog("hotkeys")}
        className={clsx(
          "mt-auto hidden cursor-pointer rounded-md border-0 bg-transparent p-0 text-center font-mono text-[10px] text-faint transition-colors duration-200 hover:text-fg tablet:block",
          focusVisibleRing,
        )}
      >
        {t("shell.keysHint")}
      </button>
    </nav>
  );
}
