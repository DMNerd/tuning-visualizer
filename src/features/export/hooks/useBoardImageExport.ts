import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import { withToastPromise } from "@shared/lib/toast";
import {
  PNG_EXPORT_SCALE,
  EXPORT_PADDING,
  type downloadPNG as downloadPNGFn,
  type downloadSVG as downloadSVGFn,
  type printFretboard as printFretboardFn,
} from "@features/export/model/svgExport";
import type { ExportHeader } from "@features/export/model/svgExportComposition";

export type BoardImageExportInput = {
  boardRef?: RefObject<SVGSVGElement | null>;
  fileBase?: string;
  downloadPNG?: typeof downloadPNGFn;
  downloadSVG?: typeof downloadSVGFn;
  printFretboard?: typeof printFretboardFn;
  buildHeader?: () => ExportHeader;
};

function requireBoard(boardRef: BoardImageExportInput["boardRef"]) {
  const svg = boardRef?.current;
  if (!svg) throw new Error("Fretboard is not mounted.");
  return svg;
}

// PNG / SVG / print of the live board, each reported through a toast.
export function useBoardImageExport({
  boardRef,
  fileBase,
  downloadPNG,
  downloadSVG,
  printFretboard,
  buildHeader,
}: BoardImageExportInput) {
  const { t } = useTranslation();
  const safeFileBase = fileBase || "fretboard";

  const exportPng = () =>
    withToastPromise(
      () =>
        downloadPNG?.(
          requireBoard(boardRef),
          safeFileBase,
          PNG_EXPORT_SCALE,
          EXPORT_PADDING,
          buildHeader?.(),
        ),
      {
        loading: t("export.pngLoading"),
        success: t("export.pngSuccess"),
        error: t("export.pngError"),
      },
      "export-png",
    );

  const exportSvg = () =>
    withToastPromise(
      () =>
        downloadSVG?.(requireBoard(boardRef), safeFileBase, buildHeader?.()),
      {
        loading: t("export.svgLoading"),
        success: t("export.svgSuccess"),
        error: t("export.svgError"),
      },
      "export-svg",
    );

  const print = () =>
    withToastPromise(
      () => printFretboard?.(requireBoard(boardRef), buildHeader?.()),
      {
        loading: t("export.printLoading"),
        success: t("export.printSuccess"),
        error: t("export.printError"),
      },
      "export-print",
    );

  return { exportPng, exportSvg, print };
}
