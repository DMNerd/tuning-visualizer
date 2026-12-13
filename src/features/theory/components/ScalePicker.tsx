import BaseCombobox from "@shared/ui/BaseCombobox";
import clsx from "clsx";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { scaleOptionKey } from "@features/theory/model/scaleOptionKey";
import type { ScaleDef } from "@domain/theory/scales";

export type ScalePickerProps = {
  id?: string;
  className?: string;
  scaleOptions?: ScaleDef[];
  scale: string;
  setScale: (scale: string) => void;
  "aria-labelledby"?: string;
};

export default function ScalePicker({
  id,
  className,
  scaleOptions = [],
  scale,
  setScale,
  "aria-labelledby": ariaLabelledby,
}: ScalePickerProps) {
  const { t } = useTranslation();
  const getOptionKey = scaleOptionKey;
  const options = scaleOptions;
  const getOptionLabel = useCallback((opt: ScaleDef) => opt.label, []);
  const getFilterTerms = useCallback(
    (opt: ScaleDef) => [opt.label, opt.systemId],
    [],
  );
  const handleSelect = useCallback(
    (option: ScaleDef | null | undefined) => {
      if (!option) return;
      setScale(option.label);
    },
    [setScale],
  );
  const renderOption = useCallback(
    (opt: ScaleDef) => (
      <>
        <span className="tv-scale-picker__option-label">{opt.label}</span>
        {opt.systemId ? (
          <span className="tv-scale-picker__option-meta">
            <span className="tv-combobox__badge tv-combobox__badge--accent">
              {opt.systemId}
            </span>
          </span>
        ) : null}
      </>
    ),
    [],
  );
  return (
    <BaseCombobox
      id={id}
      value={scale}
      onSelect={handleSelect}
      options={options}
      getOptionKey={getOptionKey}
      getOptionLabel={getOptionLabel}
      getFilterTerms={getFilterTerms}
      renderOption={renderOption}
      listClassName="tv-scale-picker__list"
      optionClassName="tv-scale-picker__option"
      emptyText={t("theory.noMatchingScales")}
      favoritesScope="scale"
      aria-labelledby={ariaLabelledby}
      className={clsx("tv-scale-picker", className)}
    />
  );
}
