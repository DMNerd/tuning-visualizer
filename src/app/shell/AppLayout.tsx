import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { FiX } from "react-icons/fi";

import { focusVisibleRing } from "@app/shell/stageStyles";

export interface AppLayoutProps {
  topBar: ReactNode;
  rail: ReactNode;
  stage: ReactNode;
  inspector: ReactNode;
  inspectorLabel: string;
  // Below the tablet breakpoint the inspector is a sheet over the stage.
  isPhone: boolean;
  inspectorOpen: boolean;
  onCloseInspector: () => void;
  transport?: ReactNode;
  modals: ReactNode;
  toaster: ReactNode;
}

const RAIL_SELECTOR = ".tv-shell__rail";

function focusActiveRailButton() {
  const button = document.querySelector<HTMLElement>(
    `${RAIL_SELECTOR} [data-active]`,
  );
  button?.focus();
}

function isInsideOpenWidget(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(target.closest("[role='combobox'][aria-expanded='true']"))
  );
}

function useSheetBehaviour(
  active: boolean,
  sheetRef: RefObject<HTMLElement | null>,
  onClose: () => void,
) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!active || !sheet) return undefined;

    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    sheet.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      // Open comboboxes and modals handle their own Esc first.
      if (isInsideOpenWidget(event.target)) return;
      if (document.querySelector("[aria-modal='true']")) return;
      event.preventDefault();
      onCloseRef.current();
    };
    // Taps elsewhere in the app close the sheet and still reach their
    // target; portalled modals and listboxes live outside the shell.
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node) || sheet.contains(target)) return;
      if (!(target instanceof Element)) return;
      if (!target.closest(".tv-shell") || target.closest(RAIL_SELECTOR)) return;
      onCloseRef.current();
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      const focusWasInSheet =
        sheet.contains(document.activeElement) ||
        document.activeElement === document.body;
      if (!focusWasInSheet) return;
      if (opener?.closest(RAIL_SELECTOR) && document.contains(opener)) {
        opener.focus();
      } else {
        focusActiveRailButton();
      }
    };
  }, [active, sheetRef]);
}

export default function AppLayout({
  topBar,
  rail,
  stage,
  inspector,
  inspectorLabel,
  isPhone,
  inspectorOpen,
  onCloseInspector,
  transport,
  modals,
  toaster,
}: AppLayoutProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const sheetRef = useRef<HTMLElement>(null);
  const sheetActive = isPhone && inspectorOpen;

  useSheetBehaviour(sheetActive, sheetRef, onCloseInspector);

  return (
    <div className="tv-shell grid h-dvh max-tablet:portrait:[--tv-transport-h:57px] max-tablet:landscape:[--tv-transport-h:0px] grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto_auto] bg-bg font-sans text-control leading-[normal] text-fg [grid-template-areas:'top'_'stage'_'transport'_'rail'] max-tablet:landscape:grid-cols-[auto_minmax(0,1fr)] max-tablet:landscape:grid-rows-[auto_minmax(0,1fr)_auto] max-tablet:landscape:[grid-template-areas:'rail_top'_'rail_stage'_'rail_transport'] tablet:min-h-0 tablet:grid-cols-[auto_minmax(0,1fr)_320px] tablet:grid-rows-[auto_minmax(0,1fr)_auto] tablet:[grid-template-areas:'top_top_top'_'rail_stage_inspector'_'transport_transport_transport'] print:block print:h-auto print:min-h-0">
      <header className="tv-shell__header min-w-0 border-b border-line-soft bg-bg [grid-area:top] tablet:bg-panel">
        {topBar}
      </header>
      <div className="tv-shell__rail h-[57px] border-t border-line-soft bg-panel [grid-area:rail] max-tablet:landscape:h-auto max-tablet:landscape:w-[57px] max-tablet:landscape:border-t-0 max-tablet:landscape:border-r tablet:h-auto tablet:w-[76px] tablet:border-t-0 tablet:border-r">
        {rail}
      </div>
      <main className="tv-shell__main min-w-0 overflow-auto px-3 pt-2.5 pb-3 [grid-area:stage] tablet:px-5 tablet:py-4 print:overflow-visible">
        {stage}
      </main>
      <aside
        id="tv-inspector"
        ref={sheetRef}
        role={isPhone ? "dialog" : undefined}
        aria-label={isPhone ? undefined : inspectorLabel}
        aria-labelledby={isPhone ? titleId : undefined}
        tabIndex={isPhone ? -1 : undefined}
        className={clsx(
          "tv-shell__inspector min-w-0 overflow-y-auto overscroll-contain bg-panel [grid-area:inspector] [--card-h-lg:auto] [--card-h-md:auto] [--card-h-sm:auto] focus:outline-none",
          "max-tablet:fixed max-tablet:inset-x-0 max-tablet:bottom-[57px] max-tablet:z-30 max-tablet:flex max-tablet:max-h-[60dvh] max-tablet:flex-col max-tablet:gap-3 max-tablet:rounded-t-[14px] max-tablet:border-t max-tablet:border-control-line max-tablet:px-4 max-tablet:pb-3.5 max-tablet:shadow-[0_-12px_32px_rgb(0_0_0/0.45)] max-tablet:duration-200",
          "max-tablet:landscape:inset-x-auto max-tablet:landscape:top-0 max-tablet:landscape:right-0 max-tablet:landscape:bottom-0 max-tablet:landscape:max-h-none max-tablet:landscape:w-[min(330px,100%)] max-tablet:landscape:rounded-none max-tablet:landscape:border-t-0 max-tablet:landscape:border-l max-tablet:landscape:shadow-[-12px_0_32px_rgb(0_0_0/0.45)]",
          // Visibility flips at once on open (so focus can move in) and
          // only after the slide on close.
          inspectorOpen
            ? "max-tablet:transition-[translate]"
            : "max-tablet:invisible max-tablet:translate-y-[calc(100%+57px)] max-tablet:transition-[translate,visibility] max-tablet:landscape:translate-x-full max-tablet:landscape:translate-y-0",
          "tablet:flex tablet:flex-col tablet:gap-[18px] tablet:border-l tablet:border-line-soft tablet:px-[18px] tablet:py-4",
        )}
      >
        <div className="sticky top-0 z-10 flex shrink-0 items-center justify-between gap-2 bg-panel pt-3.5 tablet:hidden">
          <h2 id={titleId} className="m-0 text-[15px] font-bold text-fg">
            {inspectorLabel}
          </h2>
          <button
            type="button"
            className={clsx(
              "grid size-11 shrink-0 cursor-pointer place-items-center rounded-[10px] border-0 bg-transparent p-0 text-muted transition-colors duration-200 hover:bg-raised hover:text-fg",
              focusVisibleRing,
            )}
            aria-label={t("shell.closePanel")}
            onClick={onCloseInspector}
          >
            <FiX className="size-[18px]" aria-hidden="true" />
          </button>
        </div>
        {inspector}
      </aside>
      {transport && (
        <footer className="tv-shell__transport min-w-0 border-t border-line-soft bg-panel [grid-area:transport]">
          {transport}
        </footer>
      )}
      {modals}
      {toaster}
    </div>
  );
}
