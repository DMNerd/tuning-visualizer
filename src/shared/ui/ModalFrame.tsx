import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { FiX } from "react-icons/fi";
import clsx from "clsx";
import { useLatest } from "@shared/hooks/stateHooks";
import { useKey, useLockBodyScroll } from "@shared/hooks/domHooks";
import { buttonClass, iconButtonClass } from "@shared/ui/buttonStyles";
import { confirm, type ConfirmOptions } from "@shared/ui/confirm";
import { isTopModal, pushModal } from "@shared/ui/modalStack";
import { ModalCloseContext, useModalClose } from "@shared/ui/modalContext";

const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "a[href]",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
  "[contenteditable='true']",
].join(", ");

export type ModalSize = "dialog" | "panel" | "workspace";

export type ModalCloseHotkeyPredicate = (event: KeyboardEvent) => boolean;

export interface ModalFrameProps {
  isOpen: boolean;
  onClose?: () => void;
  size?: ModalSize;
  title: ReactNode;
  summary?: ReactNode;
  // Leading badge, e.g. the warning icon of a confirm dialog.
  icon?: ReactNode;
  // Next to the close button (e.g. a filter box).
  headerActions?: ReactNode;
  // Right after the title, before a spacer (workspace view tabs).
  headerTabs?: ReactNode;
  // Full-width row under the title (search, filter chips).
  toolbar?: ReactNode;
  // Right-aligned; put the main action last.
  footer?: ReactNode;
  footerStart?: ReactNode;
  // When set, closing asks first with confirm().
  isDirty?: boolean;
  dirtyConfirm?: ConfirmOptions;
  onCloseCancelled?: () => void;
  closeHotkeys?: ReadonlyArray<
    ModalCloseHotkeyPredicate | null | undefined | false
  >;
  bodyClassName?: string;
  children?: ReactNode;
}

export function ModalCloseButton({ label }: { label?: ReactNode }) {
  const { t } = useTranslation();
  const close = useModalClose();
  return (
    <button type="button" className={buttonClass("secondary")} onClick={close}>
      {label ?? t("common.close")}
    </button>
  );
}

const SIZE_CLASS: Record<ModalSize, string> = {
  dialog: "w-[min(100%,440px)] max-h-[calc(100dvh-1rem)]",
  panel:
    "w-[min(100%,760px)] max-h-[calc(100dvh-1rem)] tablet:max-h-[calc(100dvh-3rem)]",
  workspace:
    "w-[min(100%,1200px)] h-[calc(100dvh-1rem)] tablet:h-[calc(100dvh-3rem)]",
};

function isVisible(element: HTMLElement) {
  if (element.hidden) return false;
  return Boolean(
    element.offsetWidth ||
    element.offsetHeight ||
    element.getClientRects().length,
  );
}

function getFocusableElements(container: Element): HTMLElement[] {
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (element): element is HTMLElement =>
      element instanceof HTMLElement &&
      !element.hasAttribute("disabled") &&
      isVisible(element),
  );
}

function useFocusTrap(
  isOpen: boolean,
  cardRef: RefObject<HTMLDivElement | null>,
  isTop: () => boolean,
) {
  useEffect(() => {
    const card = cardRef.current;
    if (!isOpen || !card) return undefined;

    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    // A [data-autofocus] field first, else the first one in the body, so
    // focus doesn't start on the close button.
    const body = card.querySelector("[data-modal-body]");
    const first =
      getFocusableElements(card).find((el) =>
        el.hasAttribute("data-autofocus"),
      ) ??
      (body && getFocusableElements(body)[0]) ??
      getFocusableElements(card)[0] ??
      card;
    first.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !isTop()) return;
      const focusable = getFocusableElements(card);
      if (focusable.length === 0) {
        event.preventDefault();
        card.focus();
        return;
      }
      const head = focusable[0];
      const tail = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === head || !card.contains(active)) {
          event.preventDefault();
          tail.focus();
        }
      } else if (active === tail || !card.contains(active)) {
        event.preventDefault();
        head.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (previous && document.contains(previous)) previous.focus();
    };
  }, [isOpen, cardRef, isTop]);
}

function ModalFrame({
  isOpen,
  onClose,
  size = "panel",
  title,
  summary,
  icon,
  headerActions,
  headerTabs,
  toolbar,
  footer,
  footerStart,
  isDirty = false,
  dirtyConfirm,
  onCloseCancelled,
  closeHotkeys,
  bodyClassName,
  children,
}: ModalFrameProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const summaryId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const [modalId] = useState(() => Symbol("modal"));
  const latest = useLatest({
    onClose,
    isDirty,
    dirtyConfirm,
    onCloseCancelled,
  });
  const askingRef = useRef(false);

  useEffect(() => (isOpen ? pushModal(modalId) : undefined), [isOpen, modalId]);
  const isTop = useCallback(() => isTopModal(modalId), [modalId]);

  const close = useCallback(async () => {
    const {
      onClose: handleClose,
      isDirty: dirty,
      dirtyConfirm: options,
    } = latest.current;
    if (dirty) {
      if (askingRef.current) return;
      askingRef.current = true;
      const ok = await confirm({
        title: t("common.discardTitle"),
        message: t("common.discardMessage"),
        confirmText: t("common.discard"),
        cancelText: t("common.keepEditing"),
        ...options,
      });
      askingRef.current = false;
      if (!ok) {
        latest.current.onCloseCancelled?.();
        return;
      }
    }
    handleClose?.();
  }, [latest, t]);

  const requestClose = useCallback(() => {
    void close();
  }, [close]);

  useLockBodyScroll(isOpen);

  useKey("Escape", (event) => {
    // An inner field (e.g. the JSON editor) already handled it as a cancel
    if (!isOpen || event.defaultPrevented || !isTop()) return;
    event.preventDefault();
    requestClose();
  });

  const hotkeys = useMemo(
    () =>
      (closeHotkeys ?? []).filter(
        (hotkey): hotkey is ModalCloseHotkeyPredicate =>
          typeof hotkey === "function",
      ),
    [closeHotkeys],
  );
  useKey(
    (event) => isOpen && hotkeys.some((matches) => matches(event)),
    (event) => {
      if (!isTop()) return;
      event.preventDefault();
      requestClose();
    },
  );

  useFocusTrap(isOpen, cardRef, isTop);

  if (!isOpen || typeof document === "undefined") return null;

  const isDialog = size === "dialog";
  const isWorkspace = size === "workspace";
  const hasFooter = Boolean(footer || footerStart);

  return createPortal(
    <ModalCloseContext.Provider value={requestClose}>
      <div
        className="fixed inset-0 z-40 grid place-items-center p-2 tablet:p-6"
        role="presentation"
      >
        <div
          className="absolute inset-0 bg-[rgb(0_0_0/0.5)] backdrop-blur-[3px]"
          aria-hidden="true"
          onClick={requestClose}
        />
        <div
          ref={cardRef}
          role={isDialog ? "alertdialog" : "dialog"}
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={summary ? summaryId : undefined}
          tabIndex={-1}
          className={clsx(
            "relative flex min-h-0 flex-col overflow-hidden rounded-[16px] border border-control-line bg-panel text-fg outline-none",
            isDialog
              ? "shadow-[0_24px_60px_rgb(0_0_0/0.5)]"
              : "shadow-[0_30px_80px_rgb(0_0_0/0.6)]",
            SIZE_CLASS[size],
            isWorkspace && "leading-[normal]",
          )}
        >
          {isDialog ? (
            <header className="flex shrink-0 gap-3.5 px-5 pt-5 pb-2">
              {icon ? (
                <div className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-warn-tint text-warn-text">
                  {icon}
                </div>
              ) : null}
              <div className="flex min-w-0 flex-col gap-1.5">
                <h2
                  id={titleId}
                  className="m-0 text-[16px] leading-[normal] font-bold text-fg"
                >
                  {title}
                </h2>
                {summary ? (
                  <p
                    id={summaryId}
                    className="m-0 text-[13px] leading-normal text-fg-soft"
                  >
                    {summary}
                  </p>
                ) : null}
              </div>
            </header>
          ) : (
            <header className="flex shrink-0 flex-col gap-3 border-b border-line-soft px-4 py-3 tablet:px-5 tablet:py-4">
              <div
                className={clsx(
                  "flex items-center gap-3",
                  isWorkspace && "max-tablet:flex-wrap tablet:gap-4",
                )}
              >
                {icon ? (
                  <div className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-warn-tint text-warn-text">
                    {icon}
                  </div>
                ) : null}
                <div
                  className={clsx(
                    "flex min-w-0 flex-col gap-0.5",
                    headerTabs
                      ? "max-tablet:order-[-2] max-tablet:flex-[1_1_calc(100%-3.5rem)]"
                      : "flex-1",
                  )}
                >
                  <h2
                    id={titleId}
                    className="m-0 font-display text-[18px] leading-[normal] font-bold text-fg tablet:text-[20px]"
                  >
                    {title}
                  </h2>
                  {summary ? (
                    <p
                      id={summaryId}
                      className="m-0 text-[12px] leading-[normal] text-muted"
                    >
                      {summary}
                    </p>
                  ) : null}
                </div>
                {headerTabs ? (
                  <>
                    {headerTabs}
                    <span
                      aria-hidden="true"
                      className="hidden flex-1 tablet:block"
                    />
                  </>
                ) : null}
                {headerActions}
                <button
                  type="button"
                  className={clsx(
                    iconButtonClass,
                    headerTabs && "max-tablet:order-[-1]",
                  )}
                  aria-label={t("common.close")}
                  title={t("common.close")}
                  onClick={requestClose}
                >
                  <FiX aria-hidden="true" className="size-[18px]" />
                </button>
              </div>
              {toolbar}
            </header>
          )}
          {children ? (
            <div
              data-modal-body=""
              className={clsx(
                "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 tablet:px-5",
                isDialog ? "py-2" : "py-[18px]",
                bodyClassName,
              )}
            >
              {children}
            </div>
          ) : null}
          {hasFooter ? (
            <footer
              className={clsx(
                "flex shrink-0 flex-wrap items-center justify-end px-4 tablet:px-5",
                isWorkspace ? "gap-2.5 py-3.5" : "gap-2 py-4",
                !isDialog && "border-t border-line-soft",
              )}
            >
              {footerStart ? (
                <div
                  className={clsx(
                    "mr-auto flex flex-wrap items-center",
                    isWorkspace ? "min-w-0 flex-1 gap-2.5" : "gap-2",
                  )}
                >
                  {footerStart}
                </div>
              ) : null}
              {footer}
            </footer>
          ) : null}
        </div>
      </div>
    </ModalCloseContext.Provider>,
    document.body,
  );
}

export default ModalFrame;
