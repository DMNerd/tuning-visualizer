import { useId, useMemo } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { FiX } from "react-icons/fi";
import { FOCUS_RING } from "@shared/ui/buttonStyles";
import {
  addButtonClass,
  checkboxClass,
  fieldLabelClass,
  inputClass,
  monoInputClass,
} from "@shared/ui/fieldStyles";
import { FRETS_MAX } from "@shared/config/appDefaults";
import WholeNumberInput from "@shared/ui/WholeNumberInput";
import { isGermanicSpellingMarker } from "@domain/theory/notation";
import {
  getNeckFilterOptions,
  NECK_FILTER_MODES,
  type NeckFilterModeId,
} from "@domain/presets/neckFilterModes";
import {
  buildNoteOptionsForPack,
  type EditorPack,
} from "@features/export/model/tuningPackNormalization";
import {
  canAddString,
  canRemoveString,
  getNeckFilterMode,
  getStringRows,
  withAddedString,
  withEdo,
  withGermanSpelling,
  withName,
  withNeckFilterMode,
  withRemovedString,
  withStringGreyBefore,
  withStringNote,
  withStringStartFret,
} from "@features/export/model/tuningPackDraft";

const NECK_FILTER_LABEL_KEYS: Record<NeckFilterModeId, string> = {
  [NECK_FILTER_MODES.NONE]: "instrument.neckFilterNone",
  [NECK_FILTER_MODES.KG]: "instrument.neckFilterKg",
  [NECK_FILTER_MODES.FRETLESS]: "instrument.neckFilterFretless",
};

const ROW_GRID =
  "grid grid-cols-[2rem_minmax(0,1fr)_4.5rem_3rem_2.75rem] items-center gap-2 tablet:grid-cols-[56px_160px_120px_minmax(0,1fr)_40px] tablet:gap-2.5";

const CARET = "▾";

const colLabelClass =
  "text-[11px] leading-[normal] font-semibold tracking-[0.06em] text-muted uppercase";

const rowFieldClass = clsx(
  "tv-select--bare box-border h-11 w-full min-w-0 rounded-[7px] border border-input-line bg-bg px-2.5 font-mono text-control text-fg tablet:h-9",
  FOCUS_RING,
);

export type TuningPackFormProps = {
  pack: EditorPack;
  onChange: (pack: EditorPack) => void;
};

export default function TuningPackForm({
  pack,
  onChange,
}: TuningPackFormProps) {
  const { t } = useTranslation();
  const id = useId();
  const rows = useMemo(() => getStringRows(pack), [pack]);
  const { noteOptions } = useMemo(() => buildNoteOptionsForPack(pack), [pack]);
  const neckFilterMode = getNeckFilterMode(pack);
  const neckFilterOptions = getNeckFilterOptions({
    edo: pack.system.edo,
    boardMeta: pack.meta.board,
  });
  const isGerman = isGermanicSpellingMarker(pack.spelling);
  const colIds = {
    string: `${id}-col-string`,
    note: `${id}-col-note`,
    start: `${id}-col-start`,
    grey: `${id}-col-grey`,
  };

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="grid grid-cols-1 gap-3 phone:grid-cols-[minmax(0,1fr)_140px] tablet:grid-cols-[minmax(0,1fr)_140px_200px]">
        <label
          className={clsx(
            fieldLabelClass,
            "phone:col-span-2 tablet:col-span-1",
          )}
        >
          {t("editor.name")}
          <input
            type="text"
            value={pack.name}
            onChange={(event) => onChange(withName(pack, event.target.value))}
            aria-invalid={!pack.name.trim()}
            className={inputClass}
            data-autofocus=""
          />
        </label>
        <label className={fieldLabelClass}>
          {t("editor.edo")}
          <WholeNumberInput
            value={pack.system.edo}
            min={12}
            onCommit={(edo) => onChange(withEdo(pack, edo))}
            className={monoInputClass}
          />
        </label>
        <label className={fieldLabelClass}>
          {t("instrument.neckFilter")}
          <select
            value={neckFilterMode}
            onChange={(event) =>
              onChange(
                withNeckFilterMode(
                  pack,
                  event.target.value as NeckFilterModeId,
                ),
              )
            }
            className={clsx(inputClass, "px-2.5!")}
          >
            {neckFilterOptions.map((option) => (
              <option
                key={option.value}
                value={option.value}
                disabled={option.disabled && option.value !== neckFilterMode}
              >
                {t(NECK_FILTER_LABEL_KEYS[option.value])}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="flex min-h-11 cursor-pointer items-center gap-2.5 self-start text-control text-fg tablet:min-h-0">
        <input
          type="checkbox"
          checked={isGerman}
          onChange={(event) =>
            onChange(withGermanSpelling(pack, event.target.checked))
          }
          className={clsx(checkboxClass, "size-[18px]")}
        />
        {t("editor.germanSpelling")}
      </label>

      <div className="flex flex-col gap-1.5">
        <div className={clsx(ROW_GRID, "px-2 tablet:px-2.5")}>
          <span id={colIds.string} className={colLabelClass}>
            <span aria-hidden="true" className="tablet:hidden">
              #
            </span>
            <span className="sr-only tablet:not-sr-only">
              {t("editor.colString")}
            </span>
          </span>
          <span id={colIds.note} className={colLabelClass}>
            {t("editor.colNote")}
          </span>
          <span id={colIds.start} className={colLabelClass}>
            {t("editor.colStartFret")}
          </span>
          <span
            id={colIds.grey}
            className={clsx(colLabelClass, "max-tablet:leading-tight")}
          >
            {t("editor.colGreyBefore")}
          </span>
          <span />
        </div>
        <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
          {rows.map((row, index) => {
            const rowId = `${id}-row-${index}`;
            const options =
              row.note && !noteOptions.includes(row.note)
                ? [row.note, ...noteOptions]
                : noteOptions;
            return (
              <li
                // oxlint-disable-next-line react/no-array-index-key -- strings are identified by position
                key={index}
                className={clsx(
                  ROW_GRID,
                  "rounded-[10px] bg-raised px-2 py-1.5 tablet:px-2.5",
                )}
              >
                <span id={rowId} className="font-mono text-base text-muted">
                  {index + 1}
                </span>
                <span className="relative min-w-0">
                  <select
                    value={row.note}
                    aria-labelledby={`${colIds.note} ${rowId}`}
                    aria-invalid={!row.note && row.midi === null}
                    onChange={(event) =>
                      onChange(withStringNote(pack, index, event.target.value))
                    }
                    className={clsx(
                      rowFieldClass,
                      "cursor-pointer appearance-none pr-7 font-bold",
                    )}
                  >
                    {!row.note ? (
                      <option value="" disabled>
                        {row.midi !== null
                          ? t("editor.midiNote", { midi: row.midi })
                          : t("editor.chooseNote")}
                      </option>
                    ) : null}
                    {options.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 font-sans text-control text-faint"
                  >
                    {CARET}
                  </span>
                </span>
                <WholeNumberInput
                  value={row.startFret}
                  min={0}
                  max={FRETS_MAX}
                  aria-labelledby={`${colIds.start} ${rowId}`}
                  onCommit={(fret) =>
                    onChange(withStringStartFret(pack, index, fret))
                  }
                  className={rowFieldClass}
                />
                <span className="grid place-items-start">
                  <input
                    type="checkbox"
                    checked={row.greyBefore}
                    aria-labelledby={`${colIds.grey} ${rowId}`}
                    onChange={(event) =>
                      onChange(
                        withStringGreyBefore(pack, index, event.target.checked),
                      )
                    }
                    className={clsx(
                      checkboxClass,
                      "size-[18px] max-tablet:m-3",
                    )}
                  />
                </span>
                <button
                  type="button"
                  className={clsx(
                    "inline-grid size-11 cursor-pointer place-items-center rounded-[7px] border-0 bg-transparent text-faint transition-colors hover:bg-fg/8 hover:text-fg disabled:cursor-not-allowed disabled:opacity-40 tablet:size-9",
                    FOCUS_RING,
                  )}
                  aria-label={t("editor.removeString", { number: index + 1 })}
                  title={t("editor.removeString", { number: index + 1 })}
                  disabled={!canRemoveString(pack)}
                  onClick={() => onChange(withRemovedString(pack, index))}
                >
                  <FiX aria-hidden="true" className="size-4" />
                </button>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          className={addButtonClass}
          disabled={!canAddString(pack)}
          onClick={() =>
            onChange(
              withAddedString(
                pack,
                t("editor.stringLabel", { number: rows.length + 1 }),
              ),
            )
          }
        >
          <span aria-hidden="true">+</span>
          {t("editor.addString")}
        </button>
      </div>
    </div>
  );
}
