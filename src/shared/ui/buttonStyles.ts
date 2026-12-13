import clsx from "clsx";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "dangerGhost";

export const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "border-transparent bg-root font-semibold text-on-root hover:bg-root/85",
  secondary: "border-line bg-transparent text-fg hover:bg-fg/8",
  ghost: "border-transparent bg-transparent text-fg hover:bg-fg/8",
  danger:
    "border-transparent bg-danger-fill font-semibold text-[#fff] hover:bg-danger-fill/85",
  dangerGhost:
    "border-transparent bg-transparent text-danger hover:bg-danger/10",
};

export function buttonClass(
  variant: ButtonVariant = "secondary",
  className?: string,
) {
  return clsx(
    "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control border px-4 font-[inherit] text-control leading-tight no-underline transition-colors disabled:cursor-not-allowed disabled:opacity-50 tablet:min-h-10",
    FOCUS_RING,
    VARIANTS[variant],
    className,
  );
}

export const iconButtonClass = clsx(
  "inline-grid size-11 shrink-0 cursor-pointer place-items-center rounded-[10px] border-0 bg-transparent text-muted transition-colors hover:bg-fg/8 hover:text-fg tablet:size-10",
  FOCUS_RING,
);

export const sectionLabelClass =
  "m-0 text-xs font-semibold tracking-[0.08em] text-muted uppercase";
