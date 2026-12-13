import { memo, type ReactNode } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";

import { focusVisibleRing } from "@app/shell/stageStyles";
import { TOOL_LABEL_KEYS, useShellStore } from "@app/shell/useShellStore";

export interface PhoneTopBarProps {
  root: string;
  scale: string;
  presetName: string;
  systemId: string;
  // Only set while the chord overlay is on
  chordSymbol: string | null;
  transport: ReactNode;
}

// Brand name; not translated
const BRAND = "TuningViz";

// Compact phone bar: current scale chip, setup summary, play pill.
function PhoneTopBar({
  root,
  scale,
  presetName,
  systemId,
  chordSymbol,
  transport,
}: PhoneTopBarProps) {
  const { t } = useTranslation();
  const openTool = useShellStore((state) => state.openTool);
  const summary = [presetName, systemId, chordSymbol]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex h-11 items-center gap-2 px-3">
      <h1 className="sr-only">{BRAND}</h1>
      <button
        type="button"
        title={t("context.openTool", { tool: t(TOOL_LABEL_KEYS.scale) })}
        onClick={() => openTool("scale")}
        className={clsx(
          "relative h-[30px] max-w-[45%] shrink-0 cursor-pointer truncate rounded-[15px] border border-accent-tint-line bg-accent-tint px-2.5 font-sans text-[12px] font-semibold text-note-text before:absolute before:inset-x-0 before:-inset-y-[7px] before:content-['']",
          focusVisibleRing,
        )}
      >
        {scale ? `${root} ${scale}` : root}
      </button>
      <span className="min-w-0 truncate text-[12px] text-muted">{summary}</span>
      <span className="flex-1" />
      {transport}
    </div>
  );
}

export default memo(PhoneTopBar);
