import { useTranslation } from "react-i18next";
import clsx from "clsx";
import { InspectorDivider, InspectorPanel } from "@shared/ui/Inspector";
import {
  inspectorActionClass,
  inspectorLabelClass,
} from "@shared/ui/inspectorStyles";
import { memoWithKeys } from "@shared/lib/memo";
import { useDialogStore } from "@shared/store/useDialogStore";
import { FOCUS_RING } from "@shared/ui/buttonStyles";
import {
  useTuningFileImport,
  type ImportFromJson,
} from "@features/export/hooks/useTuningFileImport";

export type { ImportFromJson };

export type ExportControlsProps = {
  exportCurrent?: () => unknown;
  exportAll?: () => unknown;
  importFromJson?: ImportFromJson;
  onManageCustom?: () => void;
};

function ExportControls({
  exportCurrent,
  exportAll,
  importFromJson,
  onManageCustom,
}: ExportControlsProps) {
  const { t } = useTranslation();
  const showDialog = useDialogStore((state) => state.showDialog);
  const { triggerImport, inputProps } = useTuningFileImport(importFromJson);

  const fileRow = (label: string, onClick: () => void) => (
    <button
      type="button"
      className={inspectorActionClass("outline", { tall: true, spread: true })}
      onClick={onClick}
    >
      {label}
      <span className="font-mono text-[11px] text-muted" aria-hidden="true">
        {".json"}
      </span>
    </button>
  );

  return (
    <InspectorPanel id="export-controls" title={t("export.title")}>
      <div className="flex min-w-0 flex-col gap-2">
        <button
          type="button"
          className={clsx(
            "inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-[8px] border-0 bg-root px-3 font-[inherit] text-[13px] font-semibold text-on-root transition-[filter] hover:brightness-110 tablet:min-h-10",
            FOCUS_RING,
          )}
          onClick={() => showDialog("share")}
          aria-haspopup="dialog"
        >
          {t("export.openShare")}
        </button>
        <span className="text-[11.5px] text-muted">
          {t("export.openShareHint")}
        </span>
      </div>

      <InspectorDivider />

      <div className="flex min-w-0 flex-col gap-1.5">
        <span className={clsx(inspectorLabelClass, "pb-0.5")}>
          {t("export.tuningFiles")}
        </span>
        {fileRow(t("export.current"), () => void exportCurrent?.())}
        {fileRow(t("export.all"), () => void exportAll?.())}
        {fileRow(t("export.import"), triggerImport)}
        <input {...inputProps} />
        <button
          type="button"
          className={inspectorActionClass("raised", { tall: true })}
          onClick={() => onManageCustom?.()}
          disabled={!onManageCustom}
          aria-haspopup="dialog"
        >
          {t("export.manage")}
        </button>
      </div>
    </InspectorPanel>
  );
}

// React Profiler note: export controls are callback/ref heavy and do not depend
// on deep nested structures; top-level key checks avoid `dequal` cost.
const ExportControlsMemo = memoWithKeys(ExportControls, [
  "exportCurrent",
  "exportAll",
  "importFromJson",
  "onManageCustom",
]);

export default ExportControlsMemo;
