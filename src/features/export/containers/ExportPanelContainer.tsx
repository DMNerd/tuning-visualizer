import { useCallback } from "react";
import { ErrorBoundary } from "react-error-boundary";
import type { RawShareState } from "@features/share/model/shareState";

import ErrorFallback from "@shared/ui/ErrorFallback";
import ExportControls, {
  type ExportControlsProps,
} from "@features/export/components/ExportControls";
import type { BoardImageExportInput } from "@features/export/hooks/useBoardImageExport";
import { useTuningLibraryStore } from "@features/export/store/useTuningLibraryStore";

export type ExportPanelExporters = Pick<
  BoardImageExportInput,
  "downloadPNG" | "downloadSVG" | "printFretboard" | "buildHeader"
> &
  Pick<ExportControlsProps, "exportCurrent" | "exportAll" | "importFromJson">;

export type ExportPanelPackActions = {
  openManager?: () => void;
};

export type ExportPanelContainerProps = {
  fileBase: string;
  boardRef: BoardImageExportInput["boardRef"];
  exporters: ExportPanelExporters;
  packActions: ExportPanelPackActions;
  shareState?: RawShareState | null;
};

// The image exporters and share state feed the Share modal
// (ShareModalContainer); the panel itself keeps the tuning-file actions.
export default function ExportPanelContainer({
  fileBase,
  exporters,
  packActions,
}: ExportPanelContainerProps) {
  const { openManager } = packActions;
  const manageCustom = useCallback(() => {
    useTuningLibraryStore.getState().setInitialTab("mine");
    openManager?.();
  }, [openManager]);
  return (
    <ErrorBoundary FallbackComponent={ErrorFallback} resetKeys={[fileBase]}>
      <ExportControls
        exportCurrent={exporters.exportCurrent}
        exportAll={exporters.exportAll}
        importFromJson={exporters.importFromJson}
        onManageCustom={openManager ? manageCustom : undefined}
      />
    </ErrorBoundary>
  );
}
