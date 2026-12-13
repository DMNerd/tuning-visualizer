import {
  useCallback,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { useTranslation } from "react-i18next";
import i18n from "@shared/i18n";
import { clamp } from "@shared/lib/math";

export interface CommitNumberFieldParams {
  rawOverride?: number;
  textValue: string;
  min: number;
  max: number;
  setError: (message: string) => void;
  setText: (text: string) => void;
  onSubmit: (value: number) => void;
}

export interface NumberFieldParams {
  value: number;
  min: number;
  max: number;
  onSubmit: (value: number) => void;
}

export interface NumberFieldState {
  text: string;
  error: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onBlur: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  placeholder: string;
  helpText: string;
}

export function commitNumberField({
  rawOverride,
  textValue,
  min,
  max,
  setError,
  setText,
  onSubmit,
}: CommitNumberFieldParams) {
  const raw =
    typeof rawOverride === "number" ? rawOverride : parseInt(textValue, 10);

  if (!Number.isFinite(raw)) {
    setError(i18n.t("numberField.notANumber", { min, max }));
    return false;
  }

  const val = clamp(raw, min, max);
  if (val !== raw) {
    setError(i18n.t("numberField.clamped", { min, max, value: val }));
  } else {
    setError("");
  }
  onSubmit(val);
  setText(String(val));
  return true;
}

export function useNumberField({
  value,
  min,
  max,
  onSubmit,
}: NumberFieldParams): NumberFieldState {
  const { t } = useTranslation();
  const [text, setText] = useState(String(value));
  const [error, setError] = useState("");

  // a new value replaces the text being edited
  const [syncedValue, setSyncedValue] = useState(value);
  if (!Object.is(syncedValue, value)) {
    setSyncedValue(value);
    setText(String(value));
  }

  const commit = useCallback(
    (rawOverride?: number) =>
      commitNumberField({
        rawOverride,
        textValue: text,
        min,
        max,
        setError,
        setText,
        onSubmit,
      }),
    [text, min, max, onSubmit],
  );

  const revert = useCallback(() => {
    setText(String(value));
  }, [value]);

  const onBlur = useCallback(() => {
    if (!commit()) revert();
  }, [commit, revert]);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") commit();
      if (e.key === "Escape") {
        revert();
        setError("");
        e.currentTarget.blur();
      }
    },
    [commit, revert],
  );

  const onChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
  }, []);

  return {
    text,
    error,
    onChange,
    onBlur,
    onKeyDown,
    placeholder: `${min}–${max}`,
    helpText: error || t("numberField.allowedRange", { min, max }),
  };
}
