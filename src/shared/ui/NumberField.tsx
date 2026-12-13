import clsx from "clsx";
import {
  useNumberField,
  type NumberFieldParams,
} from "@shared/hooks/useNumberField";
import {
  inspectorControlClass,
  inspectorHelpClass,
  inspectorLabelClass,
} from "@shared/ui/inspectorStyles";

export interface NumberFieldProps extends NumberFieldParams {
  id: string;
  label?: string;
  disabled?: boolean;
  step?: number;
  className?: string;
  hideLabel?: boolean;
}

function NumberField({
  id,
  label,
  value,
  min,
  max,
  onSubmit,
  disabled = false,
  step = 1,
  className,
  hideLabel = false,
}: NumberFieldProps) {
  const { text, error, onChange, onBlur, onKeyDown, placeholder, helpText } =
    useNumberField({ value, min, max, onSubmit });
  const helpId = `${id}-help`;

  return (
    <div className={clsx("flex min-w-0 flex-col gap-2", className)}>
      {!hideLabel ? (
        <label className={inspectorLabelClass} htmlFor={id}>
          {label}
        </label>
      ) : null}
      <input
        id={id}
        name={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={text}
        onChange={onChange}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        aria-invalid={Boolean(error)}
        aria-describedby={helpId}
        aria-label={hideLabel ? label : undefined}
        placeholder={placeholder}
        disabled={disabled}
        className={clsx(inspectorControlClass, "font-mono")}
      />
      <small
        id={helpId}
        className={clsx(inspectorHelpClass, error && "text-danger")}
      >
        {helpText}
      </small>
    </div>
  );
}

export default NumberField;
