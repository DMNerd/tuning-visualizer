import {
  useId,
  useState,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import clsx from "clsx";
import { FiChevronDown } from "react-icons/fi";
import { FOCUS_RING } from "@shared/ui/buttonStyles";
import { inspectorLabelClass } from "@shared/ui/inspectorStyles";

export interface InspectorPanelProps {
  title: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  id?: string;
}

// One inspector pane: Space Grotesk title row, then 18px-spaced sections
// (12px in the phone sheet).
// The phone sheet header already names the pane, so the title is only
// visually hidden there.
export function InspectorPanel({
  title,
  actions,
  children,
  id,
}: InspectorPanelProps) {
  const headingId = useId();
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-3 tablet:gap-[18px]"
    >
      <div
        className={clsx(
          "flex items-center justify-between gap-2",
          !actions && "max-tablet:contents",
        )}
      >
        <h2
          id={headingId}
          className="m-0 font-display text-[18px] font-bold text-fg max-tablet:sr-only"
        >
          {title}
        </h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export interface InspectorFieldProps {
  label: ReactNode;
  // Labels a single control; otherwise the label is a span with labelId.
  htmlFor?: string;
  labelId?: string;
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
  id?: string;
}

export function InspectorField({
  label,
  htmlFor,
  labelId,
  aside,
  children,
  className,
  id,
}: InspectorFieldProps) {
  const labelNode = htmlFor ? (
    <label id={labelId} htmlFor={htmlFor} className={inspectorLabelClass}>
      {label}
    </label>
  ) : (
    <span id={labelId} className={inspectorLabelClass}>
      {label}
    </span>
  );
  return (
    <div id={id} className={clsx("flex min-w-0 flex-col gap-2", className)}>
      {aside ? (
        <div className="flex items-center justify-between gap-2">
          {labelNode}
          {aside}
        </div>
      ) : (
        labelNode
      )}
      {children}
    </div>
  );
}

export function InspectorDivider() {
  return <hr className="m-0 h-px shrink-0 border-0 bg-line-soft" />;
}

export interface InspectorDisclosureProps {
  title: ReactNode;
  children?: ReactNode;
  defaultOpen?: boolean;
  // Opens the section whenever this turns true.
  openWhen?: boolean;
  id?: string;
}

// Collapsible section with a muted "Title ▾" header.
export function InspectorDisclosure({
  title,
  children,
  defaultOpen = true,
  openWhen = false,
  id,
}: InspectorDisclosureProps) {
  const contentId = useId();
  const [open, setOpen] = useState(defaultOpen);
  const [lastOpenWhen, setLastOpenWhen] = useState(openWhen);
  if (lastOpenWhen !== openWhen) {
    setLastOpenWhen(openWhen);
    if (openWhen) setOpen(true);
  }
  return (
    <div id={id} className="flex min-w-0 flex-col gap-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className={clsx(
          inspectorLabelClass,
          "-my-2 flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-[6px] border-0 bg-transparent p-0 text-left font-[inherit] hover:text-fg tablet:-my-1 tablet:min-h-6",
          FOCUS_RING,
        )}
      >
        {title}
        <FiChevronDown
          aria-hidden="true"
          className={clsx(
            "size-4 shrink-0 transition-transform",
            !open && "-rotate-90",
          )}
        />
      </button>
      <div
        id={contentId}
        hidden={!open}
        className={clsx("min-w-0 flex-col gap-2", open ? "flex" : "hidden")}
      >
        {children}
      </div>
    </div>
  );
}

export type InspectorSelectProps = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  "size"
> & {
  // "sm": the 34px variant (string tuning, language)
  size?: "md" | "sm";
  mono?: boolean;
  centered?: boolean;
  wrapperClassName?: string;
};

// Native select dressed as the design's "Value ▾" field.
export function InspectorSelect({
  className,
  size = "md",
  mono = false,
  centered = false,
  wrapperClassName,
  children,
  ...rest
}: InspectorSelectProps) {
  const small = size === "sm";
  return (
    <div className={clsx("relative min-w-0", wrapperClassName)}>
      <select
        {...rest}
        className={clsx(
          // tv-select--bare: skips the legacy forced dark select background
          "tv-select--bare box-border h-11 w-full min-w-0 cursor-pointer appearance-none border border-input-line bg-bg font-[inherit] text-fg disabled:cursor-not-allowed disabled:opacity-50",
          FOCUS_RING,
          small
            ? "rounded-[7px] text-[12.5px] tablet:h-[34px]"
            : "rounded-[8px] text-[13px] tablet:h-10",
          small || centered ? "pr-6 pl-2" : "pr-8 pl-3",
          centered && "text-center",
          mono && "font-mono",
          className,
        )}
      >
        {children}
      </select>
      <FiChevronDown
        aria-hidden="true"
        className={clsx(
          "pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted",
          small || centered ? "right-1.5" : "right-2.5",
        )}
      />
    </div>
  );
}
