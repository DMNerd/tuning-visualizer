import { ShareModal } from "@features/share";
import { useDialogStore } from "@shared/store/useDialogStore";
import { useBoardImageExport } from "@features/export/hooks/useBoardImageExport";
import type { ExportPanelContainerProps } from "@features/export/containers/ExportPanelContainer";

export type ShareModalContainerProps = Pick<
  ExportPanelContainerProps,
  "boardRef" | "fileBase" | "exporters" | "shareState"
>;

export default function ShareModalContainer({
  boardRef,
  fileBase,
  exporters,
  shareState,
}: ShareModalContainerProps) {
  const isOpen = useDialogStore((state) => state.openDialog === "share");
  const closeDialog = useDialogStore((state) => state.closeDialog);
  const image = useBoardImageExport({
    boardRef,
    fileBase,
    downloadPNG: exporters.downloadPNG,
    downloadSVG: exporters.downloadSVG,
    printFretboard: exporters.printFretboard,
    buildHeader: exporters.buildHeader,
  });

  return (
    <ShareModal
      isOpen={isOpen}
      onClose={closeDialog}
      appShareState={shareState}
      image={image}
    />
  );
}
