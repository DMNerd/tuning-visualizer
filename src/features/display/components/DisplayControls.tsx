import { useId } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import {
  InspectorDivider,
  InspectorPanel,
  InspectorSelect,
} from "@shared/ui/Inspector";
import {
  inspectorActionClass,
  inspectorHintClass,
  inspectorLabelClass,
} from "@shared/ui/inspectorStyles";
import { FOCUS_RING } from "@shared/ui/buttonStyles";
import { MICRO_LABEL_STYLES } from "@shared/lib/fretLabels";
import { LABEL_MODES } from "@shared/config/labelModes";
import { getDegreeColor } from "@shared/lib/degreeColors";
import { getShapeColor, getShapePaletteSize } from "@shared/lib/shapeColors";
import { memoWithShallowPick } from "@shared/lib/memo";
import { DOT_SIZE_MAX, DOT_SIZE_MIN } from "@shared/config/appDefaults";
import { SUPPORTED_LANGUAGES } from "@shared/i18n";
import { useDialogStore } from "@shared/store/useDialogStore";
import ToggleSwitch from "@shared/ui/ToggleSwitch";
import SegmentedRadioGroup from "@shared/ui/SegmentedRadioGroup";
import type { DisplayControlModel } from "@features/display/model/controlModel";
import {
  selectSetTheme,
  selectTheme,
  useThemeStore,
  type ThemePreference,
} from "@features/display/store/useThemeStore";

export type DisplayControlsProps = DisplayControlModel & {
  // App section: reset every setting (asks first)
  onResetAll?: () => void;
};

// Product name; not translated
const APP_NAME = "TuningViz";
const REPO_URL = "https://github.com/DMNerd/tuning-visualizer";
const APP_VERSION = import.meta.env.DEV
  ? "dev"
  : `v${import.meta.env.VITE_APP_VERSION}`;

const groupClass = "flex min-w-0 flex-col gap-2";

const THEME_MODES = [
  { value: "auto", labelKey: "header.themeAuto" },
  { value: "light", labelKey: "header.themeLight" },
  { value: "dark", labelKey: "header.themeDark" },
] as const satisfies readonly { value: ThemePreference; labelKey: string }[];
const linkClass = clsx(
  "rounded-[4px] text-accent-text underline-offset-2 hover:underline",
  FOCUS_RING,
);

function Swatches({
  colors,
  titleFor,
}: {
  colors: readonly string[];
  titleFor: (n: number) => string;
}) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-1 p-0 pb-1">
      {colors.map((color, i) => (
        <li
          // oxlint-disable-next-line react/no-array-index-key -- swatches are identified by position
          key={i}
          title={titleFor(i + 1)}
          className="grid size-[26px] place-items-center rounded-full font-mono text-[10.5px] font-bold text-on-root"
          style={{ background: color }}
        >
          {i + 1}
        </li>
      ))}
    </ul>
  );
}

function AppSection({ onResetAll }: { onResetAll?: () => void }) {
  const { t, i18n } = useTranslation();
  const showDialog = useDialogStore((state) => state.showDialog);
  const languageId = useId();
  const theme = useThemeStore(selectTheme);
  const setTheme = useThemeStore(selectSetTheme);
  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <span className={inspectorLabelClass}>{t("display.appSection")}</span>
      {/* Phone has no top-bar theme button. */}
      <SegmentedRadioGroup
        className="tablet:hidden"
        label={t("header.themeGroup")}
        name="themeMode"
        value={theme}
        onChange={setTheme}
        options={THEME_MODES.map((mode) => ({
          value: mode.value,
          label: t(mode.labelKey),
        }))}
      />
      <div className="flex items-center justify-between gap-3 text-[12.5px] text-fg">
        <label htmlFor={languageId}>{t("display.language")}</label>
        <InspectorSelect
          id={languageId}
          size="sm"
          className="rounded-[8px]!"
          wrapperClassName="w-[150px] shrink-0"
          value={i18n.resolvedLanguage}
          onChange={(e) => void i18n.changeLanguage(e.target.value)}
        >
          {SUPPORTED_LANGUAGES.map(({ code, label }) => (
            <option key={code} value={code} lang={code}>
              {label}
            </option>
          ))}
        </InspectorSelect>
      </div>
      <button
        type="button"
        className={inspectorActionClass()}
        aria-haspopup="dialog"
        aria-keyshortcuts="F1"
        onClick={() => showDialog("hotkeys")}
      >
        {t("display.shortcuts")}
        <span className="font-mono text-muted" aria-hidden="true">
          {"F1"}
        </span>
      </button>
      {onResetAll ? (
        <button
          type="button"
          className={inspectorActionClass("danger")}
          onClick={onResetAll}
        >
          {t("display.resetAll")}
        </button>
      ) : null}
      <div className="flex items-center justify-between gap-2 text-[11.5px] text-faint">
        <span className="font-mono">{`${APP_NAME} ${APP_VERSION}`}</span>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          {t("display.sourceOnGithub")}
        </a>
      </div>
    </div>
  );
}

function DisplayControls({
  state,
  actions,
  meta,
  onResetAll,
}: DisplayControlsProps) {
  const { t } = useTranslation();
  const {
    show,
    showOpen,
    showFretNums,
    dotSize,
    openOnlyInMode,
    accidental,
    noteNaming,
    microLabelStyle,
    colorByDegree,
    colorByShape,
    lefty,
  } = state;
  const {
    setShow,
    setShowOpen,
    setShowFretNums,
    setDotSize,
    setOpenOnlyInMode,
    setAccidental,
    setNoteNaming,
    setMicroLabelStyle,
    setColorByDegree,
    setColorByShape,
    setLefty,
  } = actions;
  const degreeCount = Math.max(1, meta?.degreeCount ?? 7);
  const openNotesMode =
    showOpen === false
      ? "off"
      : openOnlyInMode === "chord"
        ? "chord"
        : openOnlyInMode === "scale"
          ? "scale"
          : "all";
  const dotSizeId = useId();
  const degreeColors = Array.from({ length: degreeCount }, (_, i) =>
    getDegreeColor(i + 1, degreeCount),
  );
  const shapeColors = Array.from({ length: getShapePaletteSize() }, (_, i) =>
    getShapeColor(i),
  );

  return (
    <InspectorPanel title={t("display.title")}>
      <SegmentedRadioGroup
        label={t("display.accidentals")}
        name="accidental"
        value={accidental}
        onChange={setAccidental}
        options={[
          { value: "sharp", label: t("display.accidentalSharp") },
          { value: "flat", label: t("display.accidentalFlat") },
          { value: "both", label: t("display.accidentalBoth") },
        ]}
      />

      <SegmentedRadioGroup
        label={t("display.noteNaming")}
        name="noteNaming"
        value={noteNaming}
        onChange={setNoteNaming}
        options={[
          { value: "english", label: t("display.namingEnglish") },
          { value: "german", label: t("display.namingGerman") },
        ]}
      />

      <div className={groupClass}>
        <SegmentedRadioGroup
          label={t("display.microLabels")}
          name="microLabelStyle"
          value={microLabelStyle}
          onChange={(next) => setMicroLabelStyle(next)}
          options={[
            {
              value: MICRO_LABEL_STYLES.Letters,
              label: t("display.microLetters"),
            },
            {
              value: MICRO_LABEL_STYLES.Accidentals,
              label: t("display.microAccidentals"),
            },
            {
              value: MICRO_LABEL_STYLES.Fractions,
              label: t("display.microFractions"),
            },
          ]}
        />
        <span className={clsx(inspectorHintClass, "max-tablet:hidden")}>
          {t("display.labelModesHint")}
        </span>
      </div>

      {/* Phone has no board toolbar, so label modes live here. */}
      <SegmentedRadioGroup
        className="tablet:hidden"
        columns={3}
        label={t("display.labels")}
        name="labelMode"
        value={show}
        onChange={setShow}
        options={LABEL_MODES.map((mode) => ({
          value: mode.value,
          label: t(mode.labelKey),
        }))}
      />

      <InspectorDivider />

      <div className={groupClass}>
        <span className={inspectorLabelClass}>{t("display.noteColors")}</span>
        <ToggleSwitch
          id="colorByDegree"
          name="colorByDegree"
          checked={colorByDegree}
          onChange={(e) => {
            setColorByDegree(e.target.checked);
            if (e.target.checked) setColorByShape(false);
          }}
        >
          {t("display.colorDegree")}
        </ToggleSwitch>
        <Swatches
          colors={degreeColors}
          titleFor={(degree) => t("display.degree", { degree })}
        />
        <ToggleSwitch
          id="colorByShape"
          name="colorByShape"
          checked={colorByShape}
          onChange={(e) => {
            setColorByShape(e.target.checked);
            if (e.target.checked) setColorByDegree(false);
          }}
        >
          {t("display.colorShape")}
        </ToggleSwitch>
        {colorByShape ? (
          <Swatches
            colors={shapeColors}
            titleFor={(shape) => t("display.shape", { shape })}
          />
        ) : null}
      </div>

      <SegmentedRadioGroup
        label={t("display.openNotes")}
        name="open-notes-mode"
        value={openNotesMode}
        onChange={(nextMode) => {
          setShowOpen(nextMode !== "off");
          setOpenOnlyInMode(
            nextMode === "scale" || nextMode === "chord" ? nextMode : "none",
          );
        }}
        options={[
          { value: "off", label: t("common.off") },
          { value: "all", label: t("display.openAll") },
          { value: "scale", label: t("display.openScale") },
          { value: "chord", label: t("display.openChord") },
        ]}
      />

      <div className="flex min-w-0 flex-col">
        <span className={clsx(inspectorLabelClass, "pb-1")}>
          {t("display.markersAndSizing")}
        </span>
        <ToggleSwitch
          id="showFretNums"
          name="showFretNums"
          checked={showFretNums}
          onChange={(e) => setShowFretNums(e.target.checked)}
        >
          {t("display.showFretNumbers")}
        </ToggleSwitch>
        <div className="flex min-h-11 items-center justify-between gap-3 text-[12.5px] text-fg tablet:min-h-9">
          <label htmlFor={dotSizeId}>{t("display.dotSize")}</label>
          <input
            id={dotSizeId}
            name="dotSize"
            type="range"
            min={DOT_SIZE_MIN}
            max={DOT_SIZE_MAX}
            value={dotSize}
            onChange={(e) => setDotSize(parseInt(e.target.value, 10))}
            className={clsx(
              "m-0 h-11 w-[140px] cursor-pointer bg-transparent accent-[var(--root)] tablet:h-6",
              FOCUS_RING,
            )}
          />
        </div>
        <ToggleSwitch
          id="lefty"
          name="lefty"
          checked={lefty}
          onChange={(e) => setLefty(e.target.checked)}
        >
          {t("display.lefty")}
        </ToggleSwitch>
      </div>

      <InspectorDivider />

      <AppSection onResetAll={onResetAll} />
    </InspectorPanel>
  );
}

function pickDisplayMemoProps(p: DisplayControlsProps) {
  const s: Partial<DisplayControlModel["state"]> = p.state ?? {};
  const a: Partial<DisplayControlModel["actions"]> = p.actions ?? {};
  const m: DisplayControlModel["meta"] = p.meta ?? {};
  return {
    show: s.show,
    showOpen: s.showOpen,
    showFretNums: s.showFretNums,
    dotSize: s.dotSize,
    openOnlyInMode: s.openOnlyInMode,
    accidental: s.accidental,
    noteNaming: s.noteNaming,
    microLabelStyle: s.microLabelStyle,
    colorByDegree: s.colorByDegree,
    colorByShape: s.colorByShape,
    lefty: s.lefty,
    degreeCount: m.degreeCount,
    onResetAll: p.onResetAll,
    setShow: a.setShow,
    setShowOpen: a.setShowOpen,
    setShowFretNums: a.setShowFretNums,
    setDotSize: a.setDotSize,
    setOpenOnlyInMode: a.setOpenOnlyInMode,
    setAccidental: a.setAccidental,
    setNoteNaming: a.setNoteNaming,
    setMicroLabelStyle: a.setMicroLabelStyle,
    setColorByDegree: a.setColorByDegree,
    setColorByShape: a.setColorByShape,
    setLefty: a.setLefty,
  };
}

// Dot size drags re-render often, so compare picked primitives and handler
// identities instead of a deep `dequal`.
const DisplayControlsMemo = memoWithShallowPick(
  DisplayControls,
  pickDisplayMemoProps,
);

export default DisplayControlsMemo;
