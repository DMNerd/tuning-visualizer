import clsx from "clsx";
import type { ChangeEventHandler, ReactNode } from "react";
import { checkboxClass } from "@shared/ui/fieldStyles";

export interface ToggleSwitchProps {
  id?: string;
  name?: string;
  checked: boolean;
  onChange: ChangeEventHandler<HTMLInputElement>;
  disabled?: boolean;
  // "sm": the 32px muted row nested under another setting
  size?: "md" | "sm";
  className?: string;
  children?: ReactNode;
}

// Label left, accent checkbox right (the design's checkbox row).
function ToggleSwitch({
  id,
  name,
  checked,
  onChange,
  disabled = false,
  size = "md",
  className,
  children,
}: ToggleSwitchProps) {
  const small = size === "sm";
  return (
    <label
      className={clsx(
        "flex min-h-11 min-w-0 cursor-pointer items-center justify-between gap-3 has-disabled:cursor-not-allowed has-disabled:opacity-60",
        small
          ? "text-[12px] text-muted tablet:min-h-8"
          : "text-[12.5px] text-fg tablet:min-h-9",
        className,
      )}
      htmlFor={id}
    >
      <span className="min-w-0">{children}</span>
      <input
        id={id}
        name={name}
        className={clsx(
          checkboxClass,
          small ? "size-4" : "size-[18px]",
          "shrink-0",
        )}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
    </label>
  );
}

export default ToggleSwitch;
