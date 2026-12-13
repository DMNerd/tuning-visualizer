import { useState, type InputHTMLAttributes } from "react";

export interface WholeNumberInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "type" | "min" | "max"
> {
  value: number;
  min: number;
  max?: number;
  // Called with every whole number typed inside min..max.
  onCommit: (value: number) => void;
}

// Number field that keeps its own text while typing, so clearing it or a
// partial value doesn't snap back; blur shows the committed value again.
export default function WholeNumberInput({
  value,
  min,
  max,
  onCommit,
  onBlur,
  ...rest
}: WholeNumberInputProps) {
  const [text, setText] = useState(String(value));
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    setSynced(value);
    if (Number(text) !== value) setText(String(value));
  }
  return (
    <input
      {...rest}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      step={1}
      value={text}
      onChange={(event) => {
        const raw = event.target.value;
        setText(raw);
        const next = Number(raw);
        if (
          raw.trim() !== "" &&
          Number.isInteger(next) &&
          next >= min &&
          (max === undefined || next <= max)
        ) {
          onCommit(next);
        }
      }}
      onBlur={(event) => {
        setText(String(value));
        onBlur?.(event);
      }}
    />
  );
}
