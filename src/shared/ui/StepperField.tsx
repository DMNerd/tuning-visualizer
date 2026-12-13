import clsx from "clsx";
import { useNumberField } from "@shared/hooks/useNumberField";
import { FOCUS_RING } from "@shared/ui/buttonStyles";
import { clamp } from "@shared/lib/math";
import { inspectorLabelClass } from "@shared/ui/inspectorStyles";

export interface StepperFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onSubmit: (value: number) => void;
  decrementLabel: string;
  incrementLabel: string;
  // Defaults to value ∓ 1 within min..max.
  onDecrement?: () => void;
  onIncrement?: () => void;
  // Caption under the field (e.g. the allowed range).
  hint?: string;
  disabled?: boolean;
  className?: string;
}

const stepButtonClass = clsx(
  "grid h-full w-11 shrink-0 cursor-pointer place-items-center rounded-[7px] border-0 bg-transparent p-0 font-[inherit] text-[13px] text-fg hover:bg-fg/6 disabled:cursor-not-allowed disabled:opacity-40 tablet:w-9",
  FOCUS_RING,
);

// "−  6  +" 40px stepper; the value is also typeable.
export default function StepperField({
  id,
  label,
  value,
  min,
  max,
  onSubmit,
  decrementLabel,
  incrementLabel,
  onDecrement,
  onIncrement,
  hint,
  disabled = false,
  className,
}: StepperFieldProps) {
  const { text, error, onChange, onBlur, onKeyDown } = useNumberField({
    value,
    min,
    max,
    onSubmit,
  });
  const hintId = `${id}-hint`;
  const caption = error || hint;
  const step = (delta: number) => onSubmit(clamp(value + delta, min, max));

  return (
    <div className={clsx("flex min-w-0 flex-col gap-2", className)}>
      <label className={inspectorLabelClass} htmlFor={id}>
        {label}
      </label>
      <div className="box-border flex h-11 min-w-0 items-center rounded-[8px] border border-input-line bg-bg tablet:h-10">
        <button
          type="button"
          className={stepButtonClass}
          aria-label={decrementLabel}
          disabled={disabled || value <= min}
          onClick={() => (onDecrement ? onDecrement() : step(-1))}
        >
          {"−"}
        </button>
        <input
          id={id}
          name={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={1}
          value={text}
          onChange={onChange}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={caption ? hintId : undefined}
          className={clsx(
            "h-full w-full min-w-0 flex-1 appearance-none rounded-[6px] border-0 bg-transparent p-0 text-center font-mono text-[13px] font-bold text-fg [-moz-appearance:textfield] disabled:cursor-not-allowed disabled:opacity-50 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
            FOCUS_RING,
          )}
        />
        <button
          type="button"
          className={stepButtonClass}
          aria-label={incrementLabel}
          disabled={disabled || value >= max}
          onClick={() => (onIncrement ? onIncrement() : step(1))}
        >
          {"+"}
        </button>
      </div>
      {caption ? (
        <small
          id={hintId}
          className={clsx(
            "m-0 text-[10.5px] leading-snug",
            error ? "text-danger" : "text-faint",
          )}
        >
          {caption}
        </small>
      ) : null}
    </div>
  );
}

export interface InlineNumberFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onSubmit: (value: number) => void;
  disabled?: boolean;
}

// "Label ……… [ 10 ]" row with a 72px number box.
export function InlineNumberField({
  id,
  label,
  value,
  min,
  max,
  onSubmit,
  disabled = false,
}: InlineNumberFieldProps) {
  const { text, error, onChange, onBlur, onKeyDown, helpText } = useNumberField(
    { value, min, max, onSubmit },
  );
  return (
    <div className="flex min-w-0 items-center justify-between gap-2.5 has-disabled:opacity-60">
      <label htmlFor={id} className="min-w-0 text-[12px] text-muted">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={text}
        onChange={onChange}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        title={helpText}
        className={clsx(
          "box-border h-11 w-[72px] shrink-0 rounded-[7px] border border-input-line bg-bg p-0 text-center font-mono text-[12.5px] text-fg disabled:cursor-not-allowed aria-invalid:border-danger tablet:h-8",
          FOCUS_RING,
        )}
      />
    </div>
  );
}
