import clsx from "clsx";
import { FOCUS_RING } from "@shared/ui/buttonStyles";

export const fieldLabelClass =
  "flex min-w-0 flex-col gap-1.5 text-body font-semibold text-muted";

export const inputClass = clsx(
  "tv-select--bare box-border h-11 w-full min-w-0 rounded-control border border-input-line bg-bg px-3 font-[inherit] text-control font-normal text-fg tablet:h-10 aria-invalid:border-danger disabled:opacity-50",
  FOCUS_RING,
);

export const monoInputClass = clsx(inputClass, "font-mono");

export const checkboxClass = clsx(
  "m-0 cursor-pointer accent-[var(--root)]",
  FOCUS_RING,
);

// Filter / toggle chip; pair with aria-pressed.
export function chipClass(isActive: boolean, className?: string) {
  return clsx(
    "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full px-2.5 font-[inherit] text-[12.5px] leading-[normal] transition-colors tablet:h-[34px] tablet:min-h-0 tablet:min-w-10",
    FOCUS_RING,
    isActive
      ? "border-0 bg-root font-semibold text-on-root"
      : "border border-control-line bg-transparent text-fg hover:bg-fg/8",
    className,
  );
}

// Dashed "+ Add …" button
export const addButtonClass = clsx(
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-1 self-start rounded-control border border-dashed border-input-line bg-transparent px-3 font-[inherit] text-[12.5px] leading-[normal] text-fg hover:bg-fg/8 disabled:cursor-not-allowed disabled:opacity-50 tablet:min-h-9",
  FOCUS_RING,
);

// Small uppercase section label of the workspace modals.
export const overlineClass =
  "m-0 text-[11px] leading-[normal] font-semibold tracking-[0.08em] text-muted uppercase";

// Small outlined action (card actions, "Use current setup", Copy).
export const smallButtonClass = clsx(
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[6px] border border-input-line bg-transparent px-2.5 font-[inherit] text-[12px] leading-[normal] text-fg hover:bg-fg/8 disabled:cursor-not-allowed disabled:opacity-50 tablet:h-[30px] tablet:min-h-0",
  FOCUS_RING,
);

export const asideClass = "flex min-h-0 flex-col border-line-soft bg-aside";
