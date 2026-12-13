import { useRef, type KeyboardEvent, type ReactNode } from "react";
import clsx from "clsx";
import { FOCUS_RING } from "@shared/ui/buttonStyles";
import { tabId, tabPanelId } from "@shared/ui/tabIds";

export interface SegmentedTab<V extends string> {
  value: V;
  label: ReactNode;
}

export interface SegmentedTabsProps<V extends string> {
  tabs: readonly SegmentedTab<V>[];
  value: V;
  onChange: (value: V) => void;
  label: string;
  // Base for tab / panel ids: tab `${idBase}-tab-${value}`, panel `${idBase}-panel`.
  idBase: string;
  className?: string;
  tabClassName?: string;
}

// Tablist with roving focus (arrows, Home, End); the panel is the caller's.
export default function SegmentedTabs<V extends string>({
  tabs,
  value,
  onChange,
  label,
  idBase,
  className,
  tabClassName = "px-3",
}: SegmentedTabsProps<V>) {
  const listRef = useRef<HTMLDivElement>(null);

  const focusTab = (index: number) => {
    const next = tabs[(index + tabs.length) % tabs.length];
    if (!next) return;
    onChange(next.value);
    listRef.current
      ?.querySelector<HTMLButtonElement>(
        `#${CSS.escape(tabId(idBase, next.value))}`,
      )
      ?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = tabs.findIndex((tab) => tab.value === value);
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: tabs.length - 1,
    };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault();
    focusTab(target);
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      className={clsx(
        "inline-flex shrink-0 gap-0.5 rounded-[9px] border border-line-soft bg-raised p-[3px]",
        className,
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.value === value;
        return (
          <button
            key={tab.value}
            id={tabId(idBase, tab.value)}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={tabPanelId(idBase)}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.value)}
            onKeyDown={onKeyDown}
            className={clsx(
              "min-h-11 cursor-pointer rounded-[7px] border-0 font-[inherit] text-[12.5px] leading-[normal] whitespace-nowrap transition-colors tablet:h-[30px] tablet:min-h-0",
              FOCUS_RING,
              tabClassName,
              isActive
                ? "bg-control-line font-semibold text-fg"
                : "bg-transparent text-muted hover:text-fg",
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
