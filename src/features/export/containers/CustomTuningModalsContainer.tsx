import { lazy } from "react";
import { useTranslation } from "react-i18next";
import SafeLazyModal from "@shared/ui/SafeLazyModal";
import type { TuningPackEditorModalProps } from "@features/export/components/TuningPackEditorModal";
import type { TuningLibraryModalProps } from "@features/export/components/TuningLibraryModal";
import type { PackEditorMode } from "@features/export/model/tuningPackNormalization";

const TuningPackEditorModal = lazy(
  () => import("@features/export/components/TuningPackEditorModal"),
);
const TuningLibraryModal = lazy(
  () => import("@features/export/components/TuningLibraryModal"),
);

export type PackEditorState = {
  mode?: PackEditorMode;
  initialPack?: unknown;
  originalName?: string | null;
};

export type CustomTuningModalsHandlers = {
  cancelEditor: TuningPackEditorModalProps["onCancel"];
  submitEditor: TuningPackEditorModalProps["onSubmit"];
};

export type TuningLibraryProps = Omit<TuningLibraryModalProps, "isOpen">;

export type CustomTuningModalsContainerProps = {
  modal: {
    editorState: PackEditorState | null | undefined;
    isLibraryOpen: boolean;
  };
  noteNaming: TuningPackEditorModalProps["noteNaming"];
  handlers: CustomTuningModalsHandlers;
  library: TuningLibraryProps;
};

export default function CustomTuningModalsContainer({
  modal,
  noteNaming,
  handlers,
  library,
}: CustomTuningModalsContainerProps) {
  const { t } = useTranslation();
  return (
    <>
      <SafeLazyModal
        isOpen={modal.isLibraryOpen}
        resetKeys={[modal.isLibraryOpen]}
        label={t("library.modalLabel")}
      >
        <TuningLibraryModal isOpen={modal.isLibraryOpen} {...library} />
      </SafeLazyModal>
      <SafeLazyModal
        isOpen={Boolean(modal.editorState)}
        resetKeys={[modal.editorState]}
        label={t("export.editorModalLabel")}
      >
        <TuningPackEditorModal
          isOpen={Boolean(modal.editorState)}
          mode={modal.editorState?.mode ?? "create"}
          initialPack={modal.editorState?.initialPack}
          originalName={modal.editorState?.originalName ?? undefined}
          noteNaming={noteNaming}
          onCancel={handlers.cancelEditor}
          onSubmit={handlers.submitEditor}
        />
      </SafeLazyModal>
    </>
  );
}
