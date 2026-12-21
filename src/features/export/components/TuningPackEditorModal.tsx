import { useCallback, useId, useMemo, useState } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { toast } from "react-hot-toast";
import { FiAlertTriangle, FiRotateCcw } from "react-icons/fi";
import { useLatest } from "@shared/hooks/stateHooks";
import { useKey } from "@shared/hooks/domHooks";
import { memoWithShallowPick } from "@shared/lib/memo";
import ModalFrame, { ModalCloseButton } from "@shared/ui/ModalFrame";
import SegmentedTabs from "@shared/ui/SegmentedTabs";
import { tabId, tabPanelId } from "@shared/ui/tabIds";
import {
  buttonClass,
  FOCUS_RING,
  sectionLabelClass,
} from "@shared/ui/buttonStyles";
import { asideClass, overlineClass } from "@shared/ui/fieldStyles";
import {
  checkTuningPack,
  parseTuningPack,
  type TuningPack,
} from "@features/export/model/schema";
import {
  buildTemplatePack,
  ensurePack,
  getSeedSnapshot,
  type EditorPack,
  type PackEditorMode,
} from "@features/export/model/tuningPackNormalization";
import { getNeckFilterMode } from "@features/export/model/tuningPackDraft";
import type { NoteNaming } from "@features/instrument/model/controlModel";
import TuningPackForm from "@features/export/components/TuningPackForm";
import TuningPackPreview from "@features/export/components/TuningPackPreview";
import TuningPackChecks from "@features/export/components/TuningPackChecks";
import PackJsonReference from "@features/export/components/PackJsonReference";

export type TuningPackSubmitOptions = { replaceName?: string };

type EditorView = "form" | "json";

export type TuningPackEditorModalProps = {
  isOpen: boolean;
  mode?: PackEditorMode;
  initialPack?: unknown;
  originalName?: string;
  noteNaming?: NoteNaming;
  onCancel?: () => void;
  onSubmit?: (pack: TuningPack, options: TuningPackSubmitOptions) => unknown;
};

function errorMessage(error: unknown): string | undefined {
  return error instanceof Error ? error.message : undefined;
}

const toJson = (pack: EditorPack) => JSON.stringify(pack, null, 2);

function TuningPackEditorModal({
  isOpen,
  mode = "create",
  initialPack,
  originalName,
  noteNaming = "english",
  onCancel,
  onSubmit,
}: TuningPackEditorModalProps) {
  const { t } = useTranslation();
  const idBase = useId().replace(/:/g, "");
  const [draft, setDraft] = useState(() => getSeedSnapshot(initialPack, mode));
  const [baseline, setBaseline] = useState(() => JSON.stringify(draft));
  const [view, setView] = useState<EditorView>("form");
  // JSON view: the text is the source of truth until it parses.
  const [jsonText, setJsonText] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [isSwitchBlocked, setIsSwitchBlocked] = useState(false);
  const [saveError, setSaveError] = useState("");

  const onCancelRef = useLatest(onCancel);
  const onSubmitRef = useLatest(onSubmit);

  // opening (or a new pack or mode while open) starts from a fresh draft
  const [seeded, setSeeded] = useState({ isOpen, initialPack, mode });
  if (
    seeded.isOpen !== isOpen ||
    seeded.initialPack !== initialPack ||
    seeded.mode !== mode
  ) {
    setSeeded({ isOpen, initialPack, mode });
    if (isOpen) {
      const snapshot = getSeedSnapshot(initialPack, mode);
      setDraft(snapshot);
      setBaseline(JSON.stringify(snapshot));
      setView("form");
      setJsonText("");
      setJsonError(null);
      setIsSwitchBlocked(false);
      setSaveError("");
    }
  }

  const checks = useMemo(() => checkTuningPack(draft), [draft]);
  const firstProblem = jsonError
    ? t("editor.jsonInvalid", { error: jsonError })
    : checks.find((check) => !check.ok)
      ? t("editor.fixChecks")
      : "";
  const isDirty =
    isOpen && (jsonError !== null || JSON.stringify(draft) !== baseline);

  const updateDraft = useCallback((next: EditorPack) => {
    setDraft(next);
    setSaveError("");
  }, []);

  const handleJsonChange = (text: string) => {
    setJsonText(text);
    setSaveError("");
    try {
      setDraft(ensurePack(JSON.parse(text)));
      setJsonError(null);
      setIsSwitchBlocked(false);
    } catch (error) {
      setJsonError(errorMessage(error) ?? t("editor.invalidPack"));
    }
  };

  const switchView = (next: EditorView) => {
    if (next === view) return;
    if (next === "json") {
      setJsonText(toJson(draft));
      setJsonError(null);
    } else if (jsonError) {
      setIsSwitchBlocked(true);
      return;
    }
    setIsSwitchBlocked(false);
    setView(next);
  };

  const handleReloadTemplate = () => {
    const next = buildTemplatePack(draft);
    setDraft(next);
    setJsonText(toJson(next));
    setJsonError(null);
    setIsSwitchBlocked(false);
  };

  const handleCloseCancelled = useCallback(() => {
    toast(t("editor.continueEditing"), {
      id: "warn-pack-editor-unsaved",
      duration: 4000,
      icon: <FiAlertTriangle size={20} color="var(--accent)" />,
    });
  }, [t]);

  const dirtyConfirm = useMemo(
    () => ({ message: t("editor.discardMessage") }),
    [t],
  );

  const handleSave = useCallback(() => {
    if (firstProblem) {
      toast(firstProblem, {
        id: "warn-pack-editor-invalid",
        duration: 4000,
        icon: <FiAlertTriangle size={20} color="var(--accent)" />,
      });
      return;
    }
    try {
      const normalized = parseTuningPack(draft);
      onSubmitRef.current?.(normalized, {
        replaceName: mode === "edit" ? originalName : undefined,
      });
    } catch (error) {
      setSaveError(errorMessage(error) || t("editor.saveFailed"));
    }
  }, [draft, firstProblem, mode, onSubmitRef, originalName, t]);

  useKey(
    (event) =>
      (event.key === "s" || event.key === "S") &&
      (event.metaKey || event.ctrlKey),
    (event) => {
      if (!isOpen) return;
      event.preventDefault();
      handleSave();
    },
  );

  const title =
    mode === "edit"
      ? originalName
        ? t("editor.editTitleNamed", { name: originalName })
        : t("editor.editTitle")
      : t("editor.createTitle");

  if (!isOpen) return null;

  const isSaveDisabled = Boolean(firstProblem);
  const jsonErrorId = `${idBase}-json-error`;

  return (
    <ModalFrame
      isOpen={isOpen}
      onClose={() => onCancelRef.current?.()}
      size="workspace"
      title={title}
      summary={t("editor.summary")}
      isDirty={isDirty}
      dirtyConfirm={dirtyConfirm}
      onCloseCancelled={handleCloseCancelled}
      headerActions={
        <SegmentedTabs
          tabs={[
            { value: "form", label: t("editor.modeForm") },
            { value: "json", label: t("editor.modeJson") },
          ]}
          value={view}
          onChange={switchView}
          label={t("editor.modeLabel")}
          idBase={idBase}
          className="self-center"
          tabClassName="px-3.5"
        />
      }
      bodyClassName="p-0! tablet:grid tablet:grid-cols-[minmax(0,1fr)_minmax(18rem,360px)] tablet:grid-rows-[minmax(0,1fr)] tablet:overflow-hidden"
      footerStart={
        isDirty ? (
          <span className="text-body text-note-text">
            <span aria-hidden="true">● </span>
            {t("editor.unsaved")}
          </span>
        ) : null
      }
      footer={
        <>
          <ModalCloseButton label={t("common.cancel")} />
          <button
            type="button"
            className={buttonClass("primary")}
            onClick={handleSave}
            disabled={isSaveDisabled}
            title={isSaveDisabled ? firstProblem : undefined}
          >
            {t("editor.save")}
          </button>
        </>
      }
    >
      <div
        id={tabPanelId(idBase)}
        role="tabpanel"
        aria-labelledby={tabId(idBase, view)}
        className="flex flex-col gap-4 p-4 tablet:overflow-y-auto tablet:p-5"
      >
        {isSwitchBlocked && jsonError ? (
          <p
            role="alert"
            className="m-0 rounded-control border border-danger/40 bg-danger/10 px-3 py-2 text-body text-danger"
          >
            {t("editor.jsonBlocked")}
          </p>
        ) : null}
        {view === "form" ? (
          <TuningPackForm pack={draft} onChange={updateDraft} />
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <label htmlFor={`${idBase}-json`} className={sectionLabelClass}>
                {t("editor.jsonLabel")}
              </label>
              <button
                type="button"
                className={buttonClass("ghost")}
                onClick={handleReloadTemplate}
              >
                <FiRotateCcw aria-hidden="true" className="size-4" />
                {t("editor.reloadTemplate")}
              </button>
            </div>
            <textarea
              id={`${idBase}-json`}
              value={jsonText}
              onChange={(event) => handleJsonChange(event.target.value)}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              aria-invalid={jsonError !== null}
              aria-describedby={jsonError ? jsonErrorId : undefined}
              rows={18}
              className={clsx(
                "box-border min-h-[18rem] w-full resize-y rounded-[10px] border bg-code-bg p-4 font-mono text-[12.5px] leading-[1.65] font-medium text-code-fg",
                jsonError ? "border-danger" : "border-line-soft",
                FOCUS_RING,
              )}
            />
            {jsonError ? (
              <p id={jsonErrorId} className="m-0 text-body text-danger">
                {t("editor.jsonInvalid", { error: jsonError })}
              </p>
            ) : null}
            <PackJsonReference />
          </>
        )}
        {saveError ? (
          <p role="alert" className="m-0 text-body text-danger">
            {saveError}
          </p>
        ) : null}
      </div>

      <aside
        className={clsx(
          asideClass,
          "gap-[18px] border-t p-5 tablet:overflow-y-auto tablet:border-t-0 tablet:border-l",
        )}
        aria-label={t("editor.asideLabel")}
      >
        <section className="flex flex-col gap-2">
          <h3 className={overlineClass}>{t("editor.preview")}</h3>
          <TuningPackPreview
            pack={draft}
            neckFilterMode={getNeckFilterMode(draft)}
            noteNaming={noteNaming}
          />
        </section>
        <section className="flex flex-col gap-2" aria-live="polite">
          <h3 className={overlineClass}>{t("editor.checks")}</h3>
          <TuningPackChecks
            checks={checks}
            stringCount={draft.tuning.strings.length}
          />
        </section>
      </aside>
    </ModalFrame>
  );
}

function pick(p: TuningPackEditorModalProps) {
  return {
    isOpen: p.isOpen,
    mode: p.mode,
    initialPack: p.initialPack,
    originalName: p.originalName,
    noteNaming: p.noteNaming,
    onCancel: p.onCancel,
    onSubmit: p.onSubmit,
  };
}

// Comparator strategy: shallow/reference-first checks for large modal payloads.
// Upstream should keep initialPack and submit/cancel handlers referentially stable.
const TuningPackEditorModalMemo = memoWithShallowPick(
  TuningPackEditorModal,
  pick,
);

export default TuningPackEditorModalMemo;
