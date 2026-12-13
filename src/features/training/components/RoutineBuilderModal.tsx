import {
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import clsx from "clsx";
import { useLatest } from "@shared/hooks/stateHooks";
import { toast } from "react-hot-toast";
import { useTranslation } from "react-i18next";

import ModalFrame from "@shared/ui/ModalFrame";
import WholeNumberInput from "@shared/ui/WholeNumberInput";
import { buttonClass, FOCUS_RING } from "@shared/ui/buttonStyles";
import {
  addButtonClass,
  asideClass,
  fieldLabelClass,
  inputClass,
  overlineClass,
  smallButtonClass,
} from "@shared/ui/fieldStyles";
import { showUndoToast } from "@shared/ui/undoToast";
import { copyTextWithFallback } from "@shared/lib/clipboard";
import { STR_MAX, STR_MIN } from "@shared/config/appDefaults";
import { TUNINGS } from "@domain/theory/tuning";
import {
  nameForRootPc,
  resolvePresetNamesForSystem,
  resolveScaleOptionsForSystem,
  type Routine,
  type RoutineLiveDefaults,
} from "@features/training/model/routine";
import {
  ROUTINE_BEATS_MAX,
  ROUTINE_BEATS_MIN,
} from "@features/training/model/routineLimits";
import {
  formatDuration,
  routineBeats,
  routineSeconds,
  stepSeconds,
} from "@features/training/model/routineDuration";
import { buildRoutineShareModel } from "@features/training/model/routineShareModel";
import { useRoutineDraft } from "@features/training/hooks/useRoutineDraft";
import type { RoutinePlaybackControls } from "@features/training/hooks/useRoutinePlayback";
import { useTrainingRoutines } from "@features/training/hooks/useTrainingRoutines";
import {
  useRoutinePlaybackStore,
  selectActiveRoutine,
  selectIsRoutinePlaying,
} from "@features/training/store/useRoutinePlaybackStore";
import { useTrainingRoutineStore } from "@features/training/store/useTrainingRoutineStore";
import RoutineLibrary from "@features/training/components/RoutineLibrary";
import RoutineScaleBlock from "@features/training/components/RoutineScaleBlock";
import { blockTone } from "@features/training/model/routineBlockTones";
import ShareQrCode from "@features/share/components/ShareQrCode";
import { optionsWithFallback } from "@features/training/model/routineOptions";
import { presetDisplayName } from "@features/instrument/model/presetBadges";

export interface RoutineBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRoutine?: Routine | null;
  onConsumedInitialRoutine?: () => void;
  routinePlayback?: Partial<
    Pick<RoutinePlaybackControls, "play" | "stop">
  > | null;
  liveDefaults?: RoutineLiveDefaults | null;
}

const chipControlClass = clsx(
  "tv-select--bare h-11 min-w-0 cursor-pointer appearance-none rounded-[6px] border-0 bg-chip px-2.5 font-[inherit] text-[12.5px] leading-[normal] text-fg hover:bg-fg/12 tablet:h-auto tablet:min-h-0 tablet:py-[5px] tablet:[field-sizing:content]",
  FOCUS_RING,
);

export default function RoutineBuilderModal({
  isOpen,
  onClose,
  initialRoutine,
  onConsumedInitialRoutine,
  routinePlayback,
  liveDefaults,
}: RoutineBuilderModalProps) {
  const { t } = useTranslation();
  const idBase = useId().replace(/:/g, "");
  const accidental = liveDefaults?.accidental;
  const noteNaming = liveDefaults?.noteNaming;
  // Single-field selectors, not the full playback state — this modal only
  // needs to know what/whether something is playing, not live beat
  // progress, and it stays mounted (just hidden) for the whole playback
  // session, so subscribing to per-beat state would re-render it for
  // nothing every beat.
  const playingRoutine = useRoutinePlaybackStore(selectActiveRoutine);
  const isRoutinePlaying = useRoutinePlaybackStore(selectIsRoutinePlaying);
  const { routines, upsertRoutine, renameRoutine, removeRoutine } =
    useTrainingRoutines();
  const {
    draft,
    loadDraft,
    resetDraft,
    renameDraft,
    setStartBlock,
    addScaleBlock,
    updateScaleBlock,
    removeScaleBlock,
    moveScaleBlock,
    moveScaleBlockTo,
  } = useRoutineDraft(initialRoutine, liveDefaults);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const expandNextRef = useRef(false);

  const onConsumedInitialRoutineRef = useLatest(onConsumedInitialRoutine);

  useEffect(() => {
    if (!initialRoutine) return;
    loadDraft(initialRoutine);
    onConsumedInitialRoutineRef.current?.();
  }, [initialRoutine, loadDraft, onConsumedInitialRoutineRef]);

  // Re-seed the Start block from the app's *current* tuning every time the
  // builder is opened fresh (not loading an imported/edited routine) — this
  // hook only mounts once for the app's lifetime, so without this the draft
  // would otherwise be stuck on whatever tuning was live the first time the
  // builder ever opened. Only touches a still-pristine draft (untouched
  // name, no scale blocks yet) so it never clobbers in-progress work.
  const draftRef = useLatest(draft);
  const liveDefaultsRef = useLatest(liveDefaults);
  const resetDraftRef = useLatest(resetDraft);
  useEffect(() => {
    if (!isOpen || initialRoutine) return;
    const live = liveDefaultsRef.current;
    const currentDraft = draftRef.current;
    const isPristine =
      !currentDraft.name.trim() && currentDraft.steps.length === 0;
    if (!isPristine || !live) return;
    resetDraftRef.current(live.systemId, live.strings, live.presetName);
  }, [isOpen, initialRoutine, draftRef, liveDefaultsRef, resetDraftRef]);

  // A newly added block opens its editor.
  const lastStepId = draft.steps[draft.steps.length - 1]?.id ?? null;
  useEffect(() => {
    if (!expandNextRef.current || !lastStepId) return;
    expandNextRef.current = false;
    setExpandedId(lastStepId);
  }, [lastStepId]);

  const systemIds = useMemo(() => Object.keys(TUNINGS), []);
  const divisions = TUNINGS[draft.startBlock.systemId]?.divisions ?? 12;
  const hasSteps = draft.steps.length > 0;
  const isSaved = routines.some((routine) => routine.id === draft.id);

  const scaleOptions = useMemo(
    () => resolveScaleOptionsForSystem(draft.startBlock.systemId, divisions),
    [draft.startBlock.systemId, divisions],
  );
  const scaleLabelOptions = useMemo(
    () => scaleOptions.map((scale) => scale.label),
    [scaleOptions],
  );
  const presetOptions = useMemo(
    () =>
      resolvePresetNamesForSystem(
        draft.startBlock.systemId,
        draft.startBlock.strings,
      ),
    [draft.startBlock.systemId, draft.startBlock.strings],
  );
  const rootLabel = (pc: number) =>
    nameForRootPc(draft.startBlock.systemId, pc, accidental, noteNaming);
  const rootPcOptions = useMemo(
    () => Array.from({ length: divisions }, (_, pc) => pc),
    [divisions],
  );
  const stringOptions = useMemo(
    () => Array.from({ length: STR_MAX - STR_MIN + 1 }, (_, i) => STR_MIN + i),
    [],
  );

  // Encoding the routine and regenerating the QR code is comparatively
  // expensive; deferring it keeps every keystroke in the name/number fields
  // responsive instead of re-encoding on each one.
  const deferredDraft = useDeferredValue(draft);
  const shareModel = useMemo(
    () =>
      buildRoutineShareModel({
        routine: deferredDraft,
        locationLike: typeof window === "undefined" ? null : window.location,
      }),
    [deferredDraft],
  );

  const totalSeconds = routineSeconds(draft);

  const save = () => {
    const name = draft.name.trim() || t("training.untitled");
    const saved = { ...draft, name, updatedAt: Date.now() };
    upsertRoutine(saved);
    if (draft.name.trim() !== name) renameDraft(name);
    return saved;
  };

  const handleSave = () => {
    save();
    toast.success(t("training.saved"), { id: "training-routine-save" });
  };

  const handlePlay = (routine: Routine) => {
    routinePlayback?.play?.(routine);
    onClose();
  };

  const handleSaveAndPlay = () => handlePlay(save());

  const handleDelete = (routine: Routine) => {
    const before = useTrainingRoutineStore.getState().routines;
    removeRoutine(routine.id);
    const after = useTrainingRoutineStore.getState().routines;
    showUndoToast(
      t("training.deleted", { name: routine.name || t("training.untitled") }),
      () => {
        const { routines: current } = useTrainingRoutineStore.getState();
        // Untouched since the delete: restore the list, order included.
        if (current === after)
          useTrainingRoutineStore.setState({ routines: before });
        else if (!current.some((r) => r.id === routine.id))
          upsertRoutine(routine);
      },
      `delete-routine-${routine.id}`,
    );
  };

  const applyCurrentSetup = () => {
    if (!liveDefaults) return;
    setStartBlock({
      ...(liveDefaults.systemId ? { systemId: liveDefaults.systemId } : {}),
      ...(liveDefaults.strings ? { strings: liveDefaults.strings } : {}),
      presetName: liveDefaults.presetName ?? "",
    });
  };

  const copyLink = async () => {
    try {
      await copyTextWithFallback(shareModel.canonicalUrl);
      toast.success(t("training.linkCopied"), {
        id: "training-routine-copy",
      });
    } catch {
      toast.error(t("training.linkCopyFailed"), {
        id: "training-routine-copy",
      });
    }
  };

  const savedRoutine = routines.find((routine) => routine.id === draft.id);

  return (
    <ModalFrame
      isOpen={isOpen}
      onClose={onClose}
      size="workspace"
      title={t("training.builderTitle")}
      summary={t("training.builderSummary")}
      bodyClassName="p-0! desk:grid desk:grid-cols-[220px_minmax(0,1fr)_280px] desk:grid-rows-[minmax(0,1fr)] desk:overflow-hidden"
      footerStart={
        <button
          type="button"
          className={buttonClass("dangerGhost", "px-3.5!")}
          onClick={() => savedRoutine && handleDelete(savedRoutine)}
          disabled={!isSaved}
        >
          {t("training.deleteRoutine")}
        </button>
      }
      footer={
        <>
          <button
            type="button"
            className={buttonClass("secondary")}
            onClick={handleSave}
          >
            {t("training.save")}
          </button>
          <button
            type="button"
            className={buttonClass("primary", "gap-1! px-[18px]!")}
            onClick={handleSaveAndPlay}
            disabled={isRoutinePlaying || !hasSteps}
          >
            <span aria-hidden="true">▶</span>
            {t("training.saveAndPlay")}
          </button>
        </>
      }
    >
      <RoutineLibrary
        routines={routines}
        activeId={draft.id}
        isRoutinePlaying={isRoutinePlaying}
        playingRoutine={playingRoutine}
        onNewRoutine={() => {
          setExpandedId(null);
          resetDraft(
            liveDefaults?.systemId ?? draft.startBlock.systemId,
            liveDefaults?.strings,
            liveDefaults?.presetName,
          );
        }}
        onStop={() => routinePlayback?.stop?.()}
        onPlay={handlePlay}
        onLoad={(routine) => {
          setExpandedId(null);
          loadDraft(routine);
        }}
        onRename={renameRoutine}
      />

      <div className="flex min-w-0 flex-col gap-3.5 p-4 tablet:px-5 tablet:py-[18px] desk:overflow-y-auto">
        <label className={fieldLabelClass}>
          {t("training.name")}
          <input
            type="text"
            value={draft.name}
            onChange={(event) => renameDraft(event.target.value)}
            placeholder={t("training.untitled")}
            className={clsx(inputClass, "text-[14px]! font-semibold!")}
            data-autofocus=""
          />
        </label>

        <section
          aria-labelledby={`${idBase}-start`}
          className="flex flex-wrap items-center gap-2 rounded-[10px] border border-line-soft bg-raised px-3.5 py-3 text-[12.5px]"
        >
          <h3
            id={`${idBase}-start`}
            className="m-0 mr-1.5 text-[12.5px] leading-[normal] font-bold text-fg"
          >
            {t("training.start")}
          </h3>
          <select
            aria-label={t("training.tuningSystem")}
            value={draft.startBlock.systemId}
            onChange={(event) =>
              setStartBlock({ systemId: event.target.value })
            }
            className={chipControlClass}
          >
            {systemIds.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
          <select
            aria-label={t("training.strings")}
            value={draft.startBlock.strings}
            onChange={(event) =>
              setStartBlock({ strings: Number(event.target.value) })
            }
            className={chipControlClass}
          >
            {optionsWithFallback(stringOptions, draft.startBlock.strings).map(
              (count) => (
                <option key={count} value={count}>
                  {t("instrument.stringCount", { count })}
                </option>
              ),
            )}
          </select>
          <select
            aria-label={t("training.preset")}
            value={draft.startBlock.presetName}
            onChange={(event) =>
              setStartBlock({ presetName: event.target.value })
            }
            className={clsx(chipControlClass, "max-w-[16rem] truncate")}
          >
            <option value="">{t("training.noPreset")}</option>
            {optionsWithFallback(
              presetOptions,
              draft.startBlock.presetName,
            ).map((name) => (
              <option key={name} value={name}>
                {presetDisplayName(t, name)}
              </option>
            ))}
          </select>
          <label className="inline-flex h-11 items-center gap-1 rounded-[6px] bg-chip px-2.5 leading-[normal] text-fg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus tablet:h-auto tablet:py-[5px]">
            {t("training.countIn")}
            <WholeNumberInput
              min={ROUTINE_BEATS_MIN}
              max={ROUTINE_BEATS_MAX}
              value={draft.startBlock.beats}
              onCommit={(beats) => setStartBlock({ beats })}
              className="min-h-0 min-w-[1ch] border-0 bg-transparent p-0 text-center font-[inherit] text-[12.5px] text-fg outline-none [field-sizing:content]"
            />
            {t("training.countInUnit", { count: draft.startBlock.beats })}
          </label>
          <button
            type="button"
            className={clsx(smallButtonClass, "ml-auto")}
            onClick={applyCurrentSetup}
            disabled={!liveDefaults}
          >
            {t("training.useCurrentSetup")}
          </button>
        </section>

        {hasSteps ? (
          <div className="flex h-[30px] gap-[3px]" aria-hidden="true">
            {draft.steps.map((step, index) => (
              <div
                key={step.id}
                className={clsx(
                  "flex min-w-0 items-center overflow-hidden rounded-[6px] px-2 text-[11px] font-semibold whitespace-nowrap text-on-root",
                  blockTone(index),
                )}
                style={{ flex: `${Math.max(stepSeconds(step), 1)} 1 0` }}
              >
                <span className="truncate">
                  {rootLabel(step.rootPc)} {step.scaleLabel.split(" ")[0]}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        <ol
          aria-label={t("training.chain")}
          className="m-0 flex list-none flex-col gap-2 p-0"
        >
          {draft.steps.map((step, index) => (
            <RoutineScaleBlock
              key={step.id}
              step={step}
              index={index}
              stepCount={draft.steps.length}
              isExpanded={expandedId === step.id}
              onToggle={(id) =>
                setExpandedId((current) => (current === id ? null : id))
              }
              scaleLabelOptions={scaleLabelOptions}
              rootPcOptions={rootPcOptions}
              rootLabel={rootLabel}
              onMove={moveScaleBlock}
              onRemove={removeScaleBlock}
              onUpdate={updateScaleBlock}
              onDragStart={setDragId}
              onDragEnd={() => setDragId(null)}
              onDropAt={(target) => {
                if (dragId) moveScaleBlockTo(dragId, target);
                setDragId(null);
              }}
            />
          ))}
        </ol>

        <button
          type="button"
          className={clsx(addButtonClass, "px-3.5! tablet:h-[38px]")}
          onClick={() => {
            expandNextRef.current = true;
            addScaleBlock();
          }}
        >
          <span aria-hidden="true">+</span>
          {t("training.addBlock")}
        </button>
      </div>

      <aside
        className={clsx(
          asideClass,
          "gap-4 border-t p-[18px] desk:overflow-y-auto desk:border-t-0 desk:border-l",
        )}
        aria-label={t("training.summaryLabel")}
      >
        <section className="flex flex-col gap-1">
          <h3 className={overlineClass}>{t("training.length")}</h3>
          <span className="font-mono text-[28px] leading-[normal] font-bold text-fg">
            {t("training.approx", { time: formatDuration(totalSeconds) })}
          </span>
          <span className="text-body text-muted">
            {t("training.lengthDetail", {
              blocks: t("training.blockCount", { count: draft.steps.length }),
              beats: t("training.beatCount", { count: routineBeats(draft) }),
            })}
          </span>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className={overlineClass}>{t("training.share")}</h3>
          {!hasSteps ? (
            <p className="m-0 text-body text-muted">
              {t("training.needBlockForLink")}
            </p>
          ) : (
            <>
              {shareModel.sizeEvaluation.allowQr ? (
                <div
                  role="img"
                  aria-label={t("training.qrPreviewAria")}
                  className="size-[168px] rounded-[8px] bg-[white] p-2.5 [&_svg]:block [&_svg]:size-[148px]"
                >
                  <ShareQrCode value={shareModel.canonicalUrl} size={148} />
                </div>
              ) : (
                <p className="m-0 text-body text-danger" role="status">
                  {t("training.qrTooLong")}
                </p>
              )}
              <div className="flex gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={shareModel.presentableUrl}
                  aria-label={t("training.link")}
                  onFocus={(event) => event.currentTarget.select()}
                  className={clsx(
                    "h-11 min-w-0 flex-1 rounded-[7px] border border-input-line bg-bg px-2.5 font-mono text-[12px] text-muted tablet:h-9",
                    FOCUS_RING,
                  )}
                />
                <button
                  type="button"
                  className={clsx(
                    smallButtonClass,
                    "shrink-0 rounded-[7px]! px-3! tablet:h-9!",
                  )}
                  onClick={() => void copyLink()}
                >
                  {t("training.copy")}
                </button>
              </div>
              {shareModel.sizeEvaluation.warn ? (
                <span className="text-body text-danger">
                  {t("share.length", {
                    length: shareModel.sizeEvaluation.length,
                  })}
                  {shareModel.sizeEvaluation.reasonCode === "qr-hard-limit"
                    ? t("share.tooLongForQr")
                    : t("share.longUrl")}
                </span>
              ) : null}
            </>
          )}
        </section>
      </aside>
    </ModalFrame>
  );
}
