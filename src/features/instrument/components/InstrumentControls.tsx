import { useId } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import PresetPicker from "@features/instrument/components/PresetPicker";
import { buildPresetBadges } from "@features/instrument/model/presetBadges";
import { presetEntryKey } from "@features/instrument/model/presetCatalog";
import {
  STR_MIN,
  STR_MAX,
  FRETS_MIN,
  FRETS_MAX,
} from "@shared/config/appDefaults";
import { withToastPromise } from "@shared/lib/toast";
import { memoWithShallowPick } from "@shared/lib/memo";
import StepperField from "@shared/ui/StepperField";
import SegmentedRadioGroup from "@shared/ui/SegmentedRadioGroup";
import {
  InspectorField,
  InspectorPanel,
  InspectorSelect,
} from "@shared/ui/Inspector";
import {
  inspectorActionClass,
  inspectorButtonClass,
  inspectorHintClass,
} from "@shared/ui/inspectorStyles";
import { FOCUS_RING } from "@shared/ui/buttonStyles";
import { renderNoteName } from "@domain/theory/notation";
import { edoInfo } from "@domain/theory/tonalAdapter";
import { normalizeIntlNoteName } from "@domain/theory/notation";
import {
  coerceNeckFilterMode,
  getNeckFilterOptions,
  NECK_FILTER_MODES,
  type NeckFilterModeId,
} from "@domain/presets/neckFilterModes";
import { isReadonlyArray } from "@shared/lib/isReadonlyArray";
import type {
  InstrumentControlActions,
  InstrumentControlMeta,
  InstrumentControlModel,
  InstrumentControlState,
} from "@features/instrument/model/controlModel";

export type InstrumentControlsProps = InstrumentControlModel;

const NECK_FILTER_LABEL_KEYS: Record<NeckFilterModeId, string> = {
  [NECK_FILTER_MODES.NONE]: "instrument.neckFilterNone",
  [NECK_FILTER_MODES.KG]: "instrument.neckFilterKg",
  [NECK_FILTER_MODES.FRETLESS]: "instrument.neckFilterFretless",
};

const NECK_FILTER_ORDER: readonly NeckFilterModeId[] = [
  NECK_FILTER_MODES.NONE,
  NECK_FILTER_MODES.KG,
  NECK_FILTER_MODES.FRETLESS,
];

// The EDO's fifth and sharp, e.g. "Fifth 14\24 (700.0¢, −2.0¢ from 3/2)"
function edoSummary(
  t: TFunction,
  language: string | undefined,
  divisions: number,
): string {
  const info = edoInfo(divisions);
  const number = (value: number, options?: Intl.NumberFormatOptions) =>
    new Intl.NumberFormat(language, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
      ...options,
    }).format(value);
  return t(
    info.spelling === "fifths"
      ? "instrument.edoFifths"
      : "instrument.edoProportional",
    {
      fifth: `${info.fifthSteps}\\${divisions}`,
      cents: number(info.fifthCents),
      error: number(info.fifthErrorCents, { signDisplay: "always" }),
      sharp: `${info.sharpSteps}\\${divisions}`,
    },
  );
}

function InstrumentControls({ state, actions, meta }: InstrumentControlsProps) {
  const { t, i18n } = useTranslation();
  const { strings, frets, tuning, systemId, selectedPreset, neckFilterMode } =
    state;
  const {
    setFrets,
    setSystemId,
    setTuning,
    handleStringsChange,
    selectPresetEntry,
    handleSaveDefault,
    setNeckFilterMode,
    handleResetFactoryDefault,
    onCreateCustomPack,
    onEditCustomPack,
    onOpenLibrary,
  } = actions;
  const { systems, sysNames, noteNaming, customPresetNames, presetCatalog } =
    meta;
  const safeSystems = systems ?? {};
  const safeSysNames = isReadonlyArray<string>(sysNames) ? sysNames : [];
  const safeTuning = Array.isArray(tuning) ? tuning : [];
  const divisions = Number(safeSystems[systemId]?.divisions) || null;
  const presetLabelId = useId();
  const tuningLabelId = useId();

  const optionEntries = Array.from(
    new Map(
      safeSysNames.map((displayName) => [
        String(
          normalizeIntlNoteName(displayName, {
            translateGerman: noteNaming === "german",
          }),
        ),
        displayName,
      ]),
    ),
  ).map(([value, label]) => ({ value, label }));

  const onSaveDefault = () =>
    withToastPromise(
      () => handleSaveDefault?.(),
      {
        loading: t("instrument.saveDefaultLoading"),
        success: t("instrument.saveDefaultSuccess"),
        error: t("instrument.saveDefaultError"),
      },
      "save-default",
    );

  const onResetFactory = () =>
    withToastPromise(
      () => handleResetFactoryDefault?.(),
      {
        loading: t("instrument.resetFactoryLoading"),
        success: t("instrument.resetFactorySuccess"),
        error: t("instrument.resetFactoryError"),
      },
      "reset-factory",
    );

  const isCustomPreset = Array.isArray(customPresetNames)
    ? customPresetNames.includes(selectedPreset)
    : false;
  const selectedEntry = (presetCatalog ?? []).find(
    (entry) => entry.key === presetEntryKey(strings, selectedPreset),
  );
  const selectedBadges = selectedEntry ? buildPresetBadges(selectedEntry) : [];
  const selectedNeckFilterMode = coerceNeckFilterMode(neckFilterMode);
  const neckFilterOptions = getNeckFilterOptions({
    edo: safeSystems?.[systemId]?.divisions,
    boardMeta: null,
  })
    .map((option) => ({
      ...option,
      label: t(NECK_FILTER_LABEL_KEYS[option.value]),
    }))
    .sort(
      (a, b) =>
        NECK_FILTER_ORDER.indexOf(a.value) - NECK_FILTER_ORDER.indexOf(b.value),
    );
  // String 1 (the highest) first, as on a tab staff.
  const tuningRows = safeTuning
    .map((note, index) => ({ note, index, stringNum: strings - index }))
    .reverse();

  return (
    <InspectorPanel
      id="instrument-controls"
      title={t("instrument.title")}
      actions={
        <button
          type="button"
          className={inspectorButtonClass}
          onClick={() => onOpenLibrary?.()}
          aria-haspopup="dialog"
        >
          {t("instrument.openLibrary")}
        </button>
      }
    >
      <InspectorField label={t("instrument.tuningSystem")} htmlFor="system">
        <InspectorSelect
          id="system"
          name="system"
          value={systemId}
          onChange={(e) => setSystemId(e.target.value)}
        >
          {Object.keys(safeSystems).map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))}
        </InspectorSelect>
        {divisions && divisions !== 12 ? (
          <span className={inspectorHintClass}>
            {edoSummary(t, i18n.resolvedLanguage, divisions)}
          </span>
        ) : null}
      </InspectorField>

      <div className="grid grid-cols-2 gap-2.5">
        <StepperField
          id="strings"
          label={t("instrument.strings")}
          value={strings}
          min={STR_MIN}
          max={STR_MAX}
          onSubmit={handleStringsChange}
          decrementLabel={t("instrument.fewerStrings")}
          incrementLabel={t("instrument.moreStrings")}
        />
        <StepperField
          id="frets"
          label={t("instrument.frets")}
          value={frets}
          min={FRETS_MIN}
          max={FRETS_MAX}
          onSubmit={setFrets}
          decrementLabel={t("instrument.fewerFrets")}
          incrementLabel={t("instrument.moreFrets")}
        />
      </div>

      <InspectorField
        label={t("instrument.preset")}
        htmlFor="preset"
        labelId={presetLabelId}
      >
        <PresetPicker
          id="preset"
          presetCatalog={presetCatalog}
          currentStrings={strings}
          selectedPreset={selectedPreset}
          onSelectEntry={selectPresetEntry}
          onOpenLibrary={onOpenLibrary}
          ariaLabelledBy={presetLabelId}
        />
        <div className="flex flex-wrap items-center gap-1.5">
          {selectedBadges.map((badge) => (
            <span
              key={badge.key}
              className={clsx(
                "inline-flex h-[22px] items-center rounded-[11px] border border-control-line bg-raised px-2 text-[11px]",
                badge.variant === "accent" ? "text-accent-text" : "text-muted",
              )}
            >
              {badge.labelOptions
                ? t(badge.labelKey, badge.labelOptions)
                : t(badge.labelKey)}
            </span>
          ))}
          <button
            type="button"
            className={clsx(
              "ml-auto inline-flex min-h-11 cursor-pointer items-center rounded-[4px] border-0 bg-transparent p-0 font-[inherit] text-[12px] text-accent-text underline-offset-2 hover:underline tablet:min-h-0",
              FOCUS_RING,
            )}
            onClick={() => onOpenLibrary?.()}
            aria-haspopup="dialog"
          >
            {t("instrument.browseGallery")}
          </button>
        </div>
      </InspectorField>

      <SegmentedRadioGroup
        label={t("instrument.neckFilter")}
        name="neck-filter-mode"
        value={selectedNeckFilterMode}
        onChange={(value) => setNeckFilterMode?.(value)}
        options={neckFilterOptions}
      />

      <InspectorField label={t("instrument.tuning")} labelId={tuningLabelId}>
        <div
          role="group"
          aria-labelledby={tuningLabelId}
          className="grid grid-cols-3 gap-1.5"
        >
          {tuningRows.map(({ note, index, stringNum }) => {
            const noteValue = String(
              normalizeIntlNoteName(note, {
                translateGerman: noteNaming === "german",
              }),
            );
            const hasOption = optionEntries.some(
              (entry) => entry.value === noteValue,
            );
            return (
              <div key={stringNum} className="flex min-w-0 flex-col gap-[3px]">
                <label
                  htmlFor={`string-${stringNum}`}
                  className="text-[10.5px] text-faint"
                >
                  {t("instrument.string", { number: stringNum })}
                </label>
                <InspectorSelect
                  id={`string-${stringNum}`}
                  name={`string-${stringNum}`}
                  value={noteValue}
                  size="sm"
                  mono
                  onChange={(e) => {
                    const value = e.target.value;
                    setTuning((d) => {
                      d[index] = value;
                    });
                  }}
                >
                  {!hasOption && (
                    <option value={noteValue}>
                      {renderNoteName(noteValue, noteNaming)}
                    </option>
                  )}
                  {optionEntries.map((entry) => (
                    <option
                      key={`${entry.value}:${entry.label}`}
                      value={entry.value}
                    >
                      {entry.label}
                    </option>
                  ))}
                </InspectorSelect>
              </div>
            );
          })}
        </div>
      </InspectorField>

      <div className="flex flex-col gap-1.5">
        <button
          type="button"
          className={inspectorActionClass("raised")}
          onClick={onSaveDefault}
        >
          {t("instrument.saveDefault", {
            system: systemId,
            count: strings,
          })}
        </button>
        {isCustomPreset ? (
          <button
            type="button"
            className={inspectorActionClass()}
            onClick={() => onEditCustomPack?.()}
          >
            {t("instrument.editPack")}
          </button>
        ) : null}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            className={inspectorActionClass()}
            onClick={() => onCreateCustomPack?.()}
          >
            {t("instrument.newPack")}
          </button>
          <button
            type="button"
            className={inspectorActionClass("muted")}
            onClick={onResetFactory}
          >
            {t("instrument.resetFactory")}
          </button>
        </div>
      </div>
    </InspectorPanel>
  );
}

function pickInstrumentMemoProps(p: InstrumentControlsProps) {
  const s: Partial<InstrumentControlState> = p.state ?? {};
  const a: Partial<InstrumentControlActions> = p.actions ?? {};
  const m: Partial<InstrumentControlMeta> = p.meta ?? {};
  return {
    strings: s.strings,
    frets: s.frets,
    tuning: s.tuning,
    systemId: s.systemId,
    selectedPreset: s.selectedPreset,
    neckFilterMode: s.neckFilterMode,
    systems: m.systems,
    sysNames: m.sysNames,
    noteNaming: m.noteNaming,
    customPresetNames: m.customPresetNames,
    presetCatalog: m.presetCatalog,
    setFrets: a.setFrets,
    setSystemId: a.setSystemId,
    setTuning: a.setTuning,
    handleStringsChange: a.handleStringsChange,
    selectPresetEntry: a.selectPresetEntry,
    handleSaveDefault: a.handleSaveDefault,
    setNeckFilterMode: a.setNeckFilterMode,
    handleResetFactoryDefault: a.handleResetFactoryDefault,
    onCreateCustomPack: a.onCreateCustomPack,
    onEditCustomPack: a.onEditCustomPack,
    onOpenLibrary: a.onOpenLibrary,
  };
}

// React Profiler note: this panel depends on array/object references from state
// and metadata, but deep structural checks are unnecessary; shallow identity
// checks match the update model from React state/Immer.
const InstrumentControlsMemo = memoWithShallowPick(
  InstrumentControls,
  pickInstrumentMemoProps,
);

export default InstrumentControlsMemo;
