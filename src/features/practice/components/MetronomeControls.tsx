import { useId } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { memoWithShallowPick } from "@shared/lib/memo";
import ToggleSwitch from "@shared/ui/ToggleSwitch";
import StepperField, { InlineNumberField } from "@shared/ui/StepperField";
import { InspectorField, InspectorSelect } from "@shared/ui/Inspector";
import { FOCUS_RING } from "@shared/ui/buttonStyles";
import {
  inspectorHintClass,
  inspectorLabelClass,
  inspectorSubgroupClass,
} from "@shared/ui/inspectorStyles";
import type {
  MetronomeControlActions,
  MetronomeControlMeta,
  MetronomeControlState,
} from "@features/practice/model/controlModel";
import type {
  MetronomeSubdivision,
  MetronomeTimeSig,
} from "@features/practice/model/metronomeTiming";

export interface MetronomeControlsProps {
  state: MetronomeControlState;
  actions: MetronomeControlActions;
  meta?: Partial<MetronomeControlMeta>;
}

const TIME_SIGNATURES = ["2/4", "3/4", "4/4", "5/4", "6/8", "7/8"];
const SUBDIVISIONS = ["Quarter", "Eighth", "Triplet", "Sixteenth"];
// Subdivision values are stored in prefs; only their labels are translated
const SUBDIVISION_LABEL_KEYS: Partial<Record<string, string>> = {
  Quarter: "practice.subdivisionQuarter",
  Eighth: "practice.subdivisionEighth",
  Triplet: "practice.subdivisionTriplet",
  Sixteenth: "practice.subdivisionSixteenth",
};

const tapButtonClass = clsx(
  "inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-[8px] border border-control-line bg-raised px-3 font-[inherit] text-[13px] text-fg transition-colors hover:border-input-line tablet:min-h-10",
  FOCUS_RING,
);

function MetronomeControls({ state, actions, meta }: MetronomeControlsProps) {
  const { t } = useTranslation();
  const tapLabelId = useId();
  const {
    bpm,
    timeSig,
    subdivision,
    countInEnabled,
    autoAdvanceEnabled,
    barsPerScale,
    announceCountInBeforeChange,
    barsRemaining,
    timedPracticeEnabled,
    practiceDurationMinutes,
    isRoutinePlaying,
  } = state;

  const {
    setBpm,
    setTimeSig,
    setSubdivision,
    setCountInEnabled,
    setAutoAdvanceEnabled,
    setBarsPerScale,
    setAnnounceCountInBeforeChange,
    setTimedPracticeEnabled,
    setPracticeDurationMinutes,
    bpmUp,
    bpmDown,
    tapTempo,
  } = actions;

  const timeSignatures = meta?.timeSignatures ?? TIME_SIGNATURES;
  const subdivisions = meta?.subdivisions ?? SUBDIVISIONS;
  const bpmMin = meta?.bpmMin ?? 20;
  const bpmMax = meta?.bpmMax ?? 300;
  const barsPerScaleMin = meta?.barsPerScaleMin ?? 1;
  const barsPerScaleMax = meta?.barsPerScaleMax ?? 64;
  const practiceDurationMin = meta?.practiceDurationMin ?? 1;
  const practiceDurationMax = meta?.practiceDurationMax ?? 180;

  return (
    <>
      <div className="grid grid-cols-2 gap-2.5">
        <StepperField
          id="metronome-bpm"
          label={t("practice.bpm")}
          value={bpm}
          min={bpmMin}
          max={bpmMax}
          onSubmit={setBpm}
          onDecrement={() => bpmDown?.()}
          onIncrement={() => bpmUp?.()}
          decrementLabel={t("practice.bpmDown")}
          incrementLabel={t("practice.bpmUp")}
          hint={`${bpmMin}–${bpmMax}`}
          disabled={isRoutinePlaying}
        />
        <div className="flex min-w-0 flex-col gap-2">
          <span className={inspectorLabelClass} id={tapLabelId}>
            {t("practice.tapTempo")}
          </span>
          <button
            type="button"
            aria-describedby={tapLabelId}
            className={tapButtonClass}
            onClick={() => tapTempo?.()}
          >
            {t("practice.tap")}
          </button>
        </div>
      </div>

      {isRoutinePlaying ? (
        <span className={inspectorHintClass}>
          {t("practice.routineControlled")}
        </span>
      ) : null}

      <div className="grid grid-cols-2 gap-2.5">
        <InspectorField
          label={t("practice.timeSignature")}
          htmlFor="metronome-time-signature"
        >
          <InspectorSelect
            id="metronome-time-signature"
            name="metronome-time-signature"
            value={timeSig}
            mono
            disabled={isRoutinePlaying}
            onChange={(e) => setTimeSig(e.target.value as MetronomeTimeSig)}
          >
            {timeSignatures.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </InspectorSelect>
        </InspectorField>
        <InspectorField
          label={t("practice.subdivision")}
          htmlFor="metronome-subdivision"
        >
          <InspectorSelect
            id="metronome-subdivision"
            name="metronome-subdivision"
            value={subdivision}
            onChange={(e) =>
              setSubdivision(e.target.value as MetronomeSubdivision)
            }
          >
            {subdivisions.map((option) => (
              <option key={option} value={option}>
                {SUBDIVISION_LABEL_KEYS[option]
                  ? t(SUBDIVISION_LABEL_KEYS[option])
                  : option}
              </option>
            ))}
          </InspectorSelect>
        </InspectorField>
      </div>

      <div className="flex min-w-0 flex-col">
        <ToggleSwitch
          id="metronome-count-in"
          name="metronome-count-in"
          checked={countInEnabled}
          onChange={(e) => setCountInEnabled(e.target.checked)}
        >
          {t("practice.countIn")}
        </ToggleSwitch>
        <ToggleSwitch
          id="metronome-timed-practice"
          name="metronome-timed-practice"
          checked={timedPracticeEnabled}
          onChange={(e) => setTimedPracticeEnabled(e.target.checked)}
        >
          {t("practice.timedPractice")}
        </ToggleSwitch>
        <div className={clsx(inspectorSubgroupClass, "pb-2")}>
          <InlineNumberField
            id="metronome-practice-duration"
            label={t("practice.practiceDuration")}
            value={practiceDurationMinutes}
            min={practiceDurationMin}
            max={practiceDurationMax}
            onSubmit={setPracticeDurationMinutes}
            disabled={!timedPracticeEnabled}
          />
        </div>
        <ToggleSwitch
          id="metronome-auto-advance"
          name="metronome-auto-advance"
          checked={autoAdvanceEnabled}
          disabled={isRoutinePlaying}
          onChange={(e) => setAutoAdvanceEnabled(e.target.checked)}
        >
          {t("practice.autoAdvance")}
        </ToggleSwitch>
        <div className={clsx(inspectorSubgroupClass, "gap-1.5 pb-1")}>
          <InlineNumberField
            id="metronome-bars-per-scale"
            label={t("practice.barsPerScale")}
            value={barsPerScale}
            min={barsPerScaleMin}
            max={barsPerScaleMax}
            onSubmit={setBarsPerScale}
            disabled={isRoutinePlaying}
          />
          <ToggleSwitch
            id="metronome-announce-count-in"
            name="metronome-announce-count-in"
            size="sm"
            checked={announceCountInBeforeChange}
            onChange={(e) => setAnnounceCountInBeforeChange(e.target.checked)}
            disabled={!autoAdvanceEnabled || isRoutinePlaying}
          >
            {t("practice.announce")}
          </ToggleSwitch>
          {autoAdvanceEnabled ? (
            <span className={inspectorHintClass} aria-live="polite">
              {t("practice.barsUntilNext", { count: barsRemaining })}
            </span>
          ) : null}
        </div>
      </div>
    </>
  );
}

function pickMetronomeMemoProps(p: MetronomeControlsProps) {
  const s: Partial<MetronomeControlState> = p.state ?? {};
  const a: Partial<MetronomeControlActions> = p.actions ?? {};
  const m: Partial<MetronomeControlMeta> = p.meta ?? {};
  return {
    bpm: s.bpm,
    timeSig: s.timeSig,
    subdivision: s.subdivision,
    countInEnabled: s.countInEnabled,
    autoAdvanceEnabled: s.autoAdvanceEnabled,
    barsPerScale: s.barsPerScale,
    announceCountInBeforeChange: s.announceCountInBeforeChange,
    barsRemaining: s.barsRemaining,
    timedPracticeEnabled: s.timedPracticeEnabled,
    practiceDurationMinutes: s.practiceDurationMinutes,
    isRoutinePlaying: s.isRoutinePlaying,
    timeSignatures: m.timeSignatures,
    subdivisions: m.subdivisions,
    bpmMin: m.bpmMin,
    bpmMax: m.bpmMax,
    barsPerScaleMin: m.barsPerScaleMin,
    barsPerScaleMax: m.barsPerScaleMax,
    practiceDurationMin: m.practiceDurationMin,
    practiceDurationMax: m.practiceDurationMax,
    setBpm: a.setBpm,
    setTimeSig: a.setTimeSig,
    setSubdivision: a.setSubdivision,
    setCountInEnabled: a.setCountInEnabled,
    setAutoAdvanceEnabled: a.setAutoAdvanceEnabled,
    setBarsPerScale: a.setBarsPerScale,
    setAnnounceCountInBeforeChange: a.setAnnounceCountInBeforeChange,
    setTimedPracticeEnabled: a.setTimedPracticeEnabled,
    setPracticeDurationMinutes: a.setPracticeDurationMinutes,
    bpmUp: a.bpmUp,
    bpmDown: a.bpmDown,
    tapTempo: a.tapTempo,
  };
}

// React Profiler note: metronome ticks can drive rapid renders; shallow key
// comparison keeps comparator overhead low while still tracking all used props.
const MetronomeControlsMemo = memoWithShallowPick(
  MetronomeControls,
  pickMetronomeMemoProps,
);

export default MetronomeControlsMemo;
