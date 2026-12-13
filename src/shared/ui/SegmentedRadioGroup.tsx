import clsx from "clsx";
import { useId, type ReactNode } from "react";
import { inspectorLabelClass } from "@shared/ui/inspectorStyles";

export interface SegmentedRadioOption<V extends string> {
  value: V;
  label: ReactNode;
  disabled?: boolean;
}

export interface SegmentedRadioGroupProps<V extends string> {
  label?: ReactNode;
  name?: string;
  value: V;
  onChange: (value: V) => void;
  options?: readonly SegmentedRadioOption<V>[] | null;
  className?: string;
  labelClassName?: string;
  // Wrap the options into rows of this many columns.
  columns?: number;
}

function SegmentedRadioGroup<V extends string>({
  label,
  name,
  value,
  onChange,
  options,
  className,
  labelClassName = inspectorLabelClass,
  columns,
}: SegmentedRadioGroupProps<V>) {
  const groupLabelId = useId();
  const optionBaseId = useId();

  return (
    <div className={clsx("flex min-w-0 flex-col gap-2", className)}>
      <span className={labelClassName} id={groupLabelId}>
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={groupLabelId}
        className={clsx(
          "grid min-w-0 gap-0.5 rounded-[9px] border border-line-soft bg-raised p-[3px]",
          !columns && "auto-cols-fr grid-flow-col",
        )}
        style={
          columns
            ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }
            : undefined
        }
      >
        {(options ?? []).map((opt, idx) => {
          const optionId = `${optionBaseId}-${idx}`;
          const isDisabled = Boolean(opt.disabled);
          return (
            <div
              className="min-w-0"
              key={opt.value}
              aria-disabled={isDisabled ? "true" : undefined}
            >
              <input
                className="peer sr-only"
                id={optionId}
                name={name}
                type="radio"
                value={opt.value}
                checked={value === opt.value}
                onChange={(event) => {
                  if (event.target.checked) {
                    onChange(opt.value);
                  }
                }}
                disabled={isDisabled}
              />
              <label
                className="flex h-full min-h-11 cursor-pointer items-center justify-center rounded-[7px] px-1 py-1 text-center text-[12px] leading-tight text-muted transition-colors peer-checked:bg-control-line peer-checked:font-semibold peer-checked:text-fg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-focus peer-disabled:cursor-not-allowed peer-disabled:opacity-50 hover:text-fg tablet:min-h-[30px]"
                htmlFor={optionId}
              >
                {opt.label}
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default SegmentedRadioGroup;
