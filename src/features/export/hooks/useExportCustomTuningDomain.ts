import { useCallback, useMemo } from "react";
import type { RawShareState } from "@features/share/model/shareState";
import type { BoardMeta, StringMeta } from "@domain/meta/meta";
import { renderNoteName } from "@domain/theory/notation";
import { slug } from "@features/export/model/svgExport";
import type { ExportHeader } from "@features/export/model/svgExportComposition";
import type { ImportFromJson } from "@features/export/components/ExportControls";
import type { BoardImageExportInput } from "@features/export/hooks/useBoardImageExport";
import type {
  CustomTuningModalsContainerProps,
  CustomTuningModalsHandlers,
  PackEditorState,
} from "@features/export/containers/CustomTuningModalsContainer";
import type { TuningPack } from "@features/export/model/schema";
import { downloadJsonFile } from "@features/export/model/tuningIO";
import {
  packFileName,
  type TuningSystems,
} from "@features/export/model/tuningLibrary";
import type { InstrumentControlModel } from "@features/instrument/model/controlModel";
import { withToastPromise } from "@shared/lib/toast";
import i18n from "@shared/i18n";
import type {
  ExportPanelContainerProps,
  ExportPanelExporters,
} from "@features/export/containers/ExportPanelContainer";
import { PANEL_CONTRACTS } from "@shared/lib/panelContracts";
import { buildExportCustomTuningDomainReturn } from "@shared/lib/domainReturnBuilders";

export type ExportCustomTuningsApi = {
  customTunings: readonly TuningPack[];
  exportCurrent: (
    tuning: string[],
    stringMeta: StringMeta[] | null | undefined,
    boardMeta: BoardMeta | null | undefined,
  ) => unknown;
  exportAll: () => unknown;
  importFromJson: ImportFromJson;
};

export type ExportCustomPackEditorApi = CustomTuningModalsHandlers & {
  editorState: PackEditorState | null | undefined;
  isManagerOpen: boolean;
  openManager: () => void;
  closeManager: () => void;
  openCreate: () => void;
  editFromManager: (pack: TuningPack) => void;
  deletePack: (pack: TuningPack) => unknown;
};

export type ExportFileExporters = Required<
  Pick<ExportPanelExporters, "downloadPNG" | "downloadSVG" | "printFretboard">
>;

export type ExportCustomTuningDomainParams = {
  boardRef: BoardImageExportInput["boardRef"];
  shareState?: RawShareState | null;
  tunings: TuningSystems;
  instrumentModel: Pick<InstrumentControlModel, "state" | "actions" | "meta">;
  root: string;
  scale: string;
  accidental: string;
  noteNaming?: string;
  strings: number;
  systemId: string;
  tuning: string[];
  stringMeta?: StringMeta[] | null;
  boardMeta?: BoardMeta | null;
  showChord: boolean;
  chordRoot: string;
  chordType: string;
  customTunings: ExportCustomTuningsApi;
  customPackEditor: ExportCustomPackEditorApi;
  exporters: ExportFileExporters;
};

export function useExportCustomTuningDomain({
  boardRef,
  shareState,
  tunings,
  instrumentModel,
  root,
  scale,
  accidental,
  noteNaming = "english",
  strings,
  systemId,
  tuning,
  stringMeta,
  boardMeta,
  showChord,
  chordRoot,
  chordType,
  customTunings,
  customPackEditor,
  exporters,
}: ExportCustomTuningDomainParams) {
  const fileBase = useMemo(
    () => slug(root, scale, accidental, `${strings}str`),
    [root, scale, accidental, strings],
  );

  const buildHeader = useCallback(
    (): ExportHeader => ({
      system: systemId,
      tuning: tuning.map((note) => renderNoteName(note, noteNaming)),
      scale,
      spelling: noteNaming === "german" ? "DE H/B" : "Intl B",
      accidental,
      strings,
      chordEnabled: showChord,
      chordRoot,
      chordType,
    }),
    [
      systemId,
      tuning,
      scale,
      noteNaming,
      accidental,
      strings,
      showChord,
      chordRoot,
      chordType,
    ],
  );

  const { openManager } = customPackEditor;
  const packActions = useMemo(() => ({ openManager }), [openManager]);

  const { downloadPNG, downloadSVG, printFretboard } = exporters;
  const { exportCurrent, exportAll, importFromJson } = customTunings;
  const exportPanel = useMemo(
    (): ExportPanelContainerProps & {
      contract: typeof PANEL_CONTRACTS.export;
    } => ({
      contract: PANEL_CONTRACTS.export,
      fileBase,
      boardRef,
      shareState,
      exporters: {
        downloadPNG,
        downloadSVG,
        printFretboard,
        buildHeader,
        exportCurrent: () => exportCurrent(tuning, stringMeta, boardMeta),
        exportAll,
        importFromJson,
      },
      packActions,
    }),
    [
      fileBase,
      boardRef,
      shareState,
      downloadPNG,
      downloadSVG,
      printFretboard,
      buildHeader,
      exportCurrent,
      exportAll,
      importFromJson,
      tuning,
      stringMeta,
      boardMeta,
      packActions,
    ],
  );

  const {
    editorState,
    isManagerOpen,
    cancelEditor,
    submitEditor,
    closeManager,
    openCreate,
    editFromManager,
    deletePack,
  } = customPackEditor;
  const customTuningPacks = customTunings.customTunings;
  const { state: instrumentState, actions, meta } = instrumentModel;

  const createFromLibrary = useCallback(() => {
    closeManager();
    openCreate();
  }, [closeManager, openCreate]);

  const exportPack = useCallback(
    (pack: TuningPack) =>
      withToastPromise(
        () => downloadJsonFile(pack, packFileName(pack.name)),
        {
          loading: i18n.t("packs.exportPackLoading"),
          success: i18n.t("packs.exportPackSuccess"),
          error: i18n.t("packs.exportError"),
        },
        "export-tuning-pack",
      ),
    [],
  );

  const modalPanel = useMemo(
    (): CustomTuningModalsContainerProps & {
      contract: typeof PANEL_CONTRACTS.customTuningModals;
    } => ({
      contract: PANEL_CONTRACTS.customTuningModals,
      modal: {
        editorState,
        isLibraryOpen: isManagerOpen,
      },
      noteNaming: meta.noteNaming,
      handlers: {
        cancelEditor,
        submitEditor,
      },
      library: {
        onClose: closeManager,
        presetCatalog: meta.presetCatalog,
        customTunings: customTuningPacks,
        systems: tunings,
        systemId: instrumentState.systemId,
        currentStrings: instrumentState.strings,
        selectedPreset: instrumentState.selectedPreset,
        noteNaming: meta.noteNaming,
        onSelectEntry: actions.selectPresetEntry,
        onCreate: createFromLibrary,
        onEdit: editFromManager,
        onDelete: deletePack,
        onExportPack: exportPack,
        onExportAll: exportAll,
        importFromJson,
      },
    }),
    [
      editorState,
      isManagerOpen,
      meta.noteNaming,
      meta.presetCatalog,
      cancelEditor,
      submitEditor,
      closeManager,
      customTuningPacks,
      tunings,
      instrumentState.systemId,
      instrumentState.strings,
      instrumentState.selectedPreset,
      actions.selectPresetEntry,
      createFromLibrary,
      editFromManager,
      deletePack,
      exportPack,
      exportAll,
      importFromJson,
    ],
  );

  return buildExportCustomTuningDomainReturn({
    fileBase,
    exportPanel,
    modalPanel,
    packActions,
  });
}
