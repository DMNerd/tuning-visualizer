import { memo } from "react";
import { useTranslation } from "react-i18next";

import { contextChip, contextChipCurrent } from "@app/shell/stageStyles";
import {
  TOOL_LABEL_KEYS,
  useShellStore,
  type ToolId,
} from "@app/shell/useShellStore";

export interface ContextBreadcrumbProps {
  strings: number;
  presetName: string;
  systemId: string;
  root: string;
  scale: string;
  // Only set while the chord overlay is on
  chordSymbol: string | null;
}

interface Crumb {
  id: string;
  tool: ToolId;
  label: string;
  // Muted lead-in, e.g. the string count before the preset name
  prefix?: string;
  current?: boolean;
}

function ContextBreadcrumb({
  strings,
  presetName,
  systemId,
  root,
  scale,
  chordSymbol,
}: ContextBreadcrumbProps) {
  const { t } = useTranslation();
  const openTool = useShellStore((state) => state.openTool);
  const stringsLabel = t("instrument.stringCountShort", { count: strings });

  const crumbs: Crumb[] = [
    presetName
      ? {
          id: "instrument",
          tool: "instrument",
          prefix: stringsLabel,
          label: presetName,
        }
      : { id: "instrument", tool: "instrument", label: stringsLabel },
    { id: "system", tool: "instrument", label: systemId },
    {
      id: "scale",
      tool: "scale",
      label: scale ? `${root} · ${scale}` : root,
      current: true,
    },
  ];
  if (chordSymbol) {
    crumbs.push({
      id: "chord",
      tool: "chord",
      label: t("context.chord", { chord: chordSymbol }),
    });
  }

  return (
    <nav aria-label={t("context.label")} className="min-w-0 flex-1">
      <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0">
        {crumbs.map((crumb, index) => (
          <li
            key={crumb.id}
            className="flex min-w-0 shrink-0 items-center gap-1.5"
          >
            {index > 0 && (
              <span aria-hidden="true" className="text-dim">
                ›
              </span>
            )}
            <button
              type="button"
              className={crumb.current ? contextChipCurrent : contextChip}
              title={t("context.openTool", {
                tool: t(TOOL_LABEL_KEYS[crumb.tool]),
              })}
              onClick={() => openTool(crumb.tool)}
            >
              {crumb.prefix && (
                <span className="shrink-0 text-muted">{crumb.prefix}</span>
              )}
              <span className="truncate">{crumb.label}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default memo(ContextBreadcrumb);
