import clsx from "clsx";
import { FOCUS_RING } from "@shared/ui/buttonStyles";

// Flat inspector language from the board-first design.
export const inspectorLabelClass = "text-[12px] font-semibold text-muted";

export const inspectorHelpClass = "m-0 text-[11.5px] leading-snug text-muted";

// 11px faint caption ("Triads · click one…")
export const inspectorHintClass = "m-0 text-[11px] leading-snug text-faint";

// 40px select / text field / combobox input
export const inspectorControlClass = clsx(
  "box-border h-11 w-full min-w-0 rounded-[8px] border border-input-line bg-bg px-3 font-[inherit] text-[13px] text-fg tablet:h-10 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger",
  FOCUS_RING,
);

// 28px pill chip
export const inspectorChipClass = clsx(
  "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[14px] border border-control-line bg-raised px-2.5 font-[inherit] text-[11.5px] leading-tight text-fg transition-colors hover:border-input-line tablet:min-h-7",
  FOCUS_RING,
);

// Outlined 30px button ("Random R")
export const inspectorButtonClass = clsx(
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] border border-control-line bg-transparent px-2.5 font-[inherit] text-[12px] text-fg transition-colors hover:bg-fg/6 disabled:cursor-not-allowed disabled:opacity-50 tablet:min-h-[30px]",
  FOCUS_RING,
);

// Square 30px icon button (reset)
export const inspectorIconButtonClass = clsx(
  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-[8px] border border-control-line bg-transparent p-0 text-muted transition-colors hover:bg-fg/6 hover:text-fg tablet:size-[30px]",
  FOCUS_RING,
);

// Full-width 36px action button. `tall`: the 38px file rows; `spread`:
// label left, meta right.
export function inspectorActionClass(
  variant: "outline" | "raised" | "muted" | "danger" = "outline",
  { tall = false, spread = false }: { tall?: boolean; spread?: boolean } = {},
) {
  return clsx(
    "inline-flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-[8px] border font-[inherit] text-[12.5px] leading-tight transition-colors disabled:cursor-not-allowed disabled:opacity-50",
    tall ? "tablet:min-h-[38px]" : "tablet:min-h-9",
    spread ? "justify-between px-3" : "justify-center px-1.5",
    FOCUS_RING,
    variant === "raised"
      ? "border-control-line bg-raised text-fg hover:border-input-line"
      : variant === "danger"
        ? "border-danger-line bg-transparent text-danger hover:bg-danger/10"
        : clsx(
            "border-control-line bg-transparent hover:bg-fg/6",
            variant === "muted" ? "text-muted hover:text-fg" : "text-fg",
          ),
  );
}

// Raised summary box ("Chord tones in scale", routine summary)
export const inspectorCardClass =
  "flex min-w-0 flex-col rounded-[10px] bg-raised px-3 py-2.5";

// Indented settings that belong to the checkbox row above
export const inspectorSubgroupClass =
  "ml-0.5 flex min-w-0 flex-col border-l-2 border-line-soft pl-3.5";

export const inspectorKeyHintClass = "font-mono text-muted";
