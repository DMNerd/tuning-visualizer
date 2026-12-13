import { useMemo } from "react";
import clsx from "clsx";
import { toast } from "react-hot-toast";
import { withToastPromise } from "@shared/lib/toast";
import { useToggle } from "@shared/hooks/stateHooks";
import { useTranslation } from "react-i18next";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";
import { confirm } from "@shared/ui/confirm";
import { performFactoryReset } from "@shared/ui/errorFallbackReset";
import { buttonClass } from "@shared/ui/buttonStyles";

export interface ErrorFallbackProps {
  error: unknown;
  resetErrorBoundary?: (...args: unknown[]) => void;
  scope?: "section" | "app";
  // Names the failed section in the heading.
  section?: "board";
}

function errorField(
  error: unknown,
  field: "name" | "message" | "stack",
): string | undefined {
  if (error == null) return undefined;
  if (typeof error !== "object" && typeof error !== "function") {
    return undefined;
  }
  const value = (error as Record<string, unknown>)[field];
  return typeof value === "string" ? value : undefined;
}

export default function ErrorFallback({
  error,
  resetErrorBoundary,
  scope = "section",
  section,
}: ErrorFallbackProps) {
  const { t } = useTranslation();
  const [open, toggleOpen] = useToggle(false);

  const summary = useMemo(() => {
    const name = errorField(error, "name") || "Error";
    const msg = errorField(error, "message") || t("errorFallback.unknownError");
    return `${name}: ${msg}`;
  }, [error, t]);

  const details = useMemo(() => {
    const info = {
      name: errorField(error, "name"),
      message: errorField(error, "message"),
      stack: errorField(error, "stack"),
      url: typeof window !== "undefined" ? window.location.href : "",
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
      // oxlint-disable-next-line react/purity -- when the error was shown; recomputed per error
      time: new Date().toISOString(),
    };
    return JSON.stringify(info, null, 2);
  }, [error]);

  const copyDetails = () =>
    withToastPromise(
      async () => {
        await navigator.clipboard.writeText(details);
      },
      {
        loading: t("errorFallback.copyLoading"),
        success: t("errorFallback.copySuccess"),
        error: t("errorFallback.copyError"),
      },
      "error-details-copy",
    );

  const hardReload = () => {
    window.location.reload();
  };

  const factoryReset = async () => {
    await performFactoryReset({
      confirm,
      onSuccess: () => {
        toast.success(t("errorFallback.storageCleared"));
      },
      onError: () => {
        toast.error(t("errorFallback.storageClearFailed"));
      },
    });
  };

  const isAppFallback = scope === "app";
  const actionClass = (variant: Parameters<typeof buttonClass>[0]) =>
    buttonClass(variant, "px-3.5! tablet:min-h-9!");

  return (
    <div
      role="alert"
      className={clsx(
        "flex flex-col gap-3 rounded-[14px] border border-danger-line bg-danger-tint p-[18px] text-fg",
        isAppFallback &&
          "mx-2 my-2 max-h-[calc(100dvh-1rem)] overflow-auto tablet:mx-auto tablet:my-6 tablet:w-[min(100%,760px)]",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <strong className="text-[15px] font-bold text-fg">
          {section === "board"
            ? t("errorFallback.boardHeading")
            : t("errorFallback.heading")}
        </strong>
        {isAppFallback ? null : (
          <span className="text-[12px] text-muted">
            {t("errorFallback.sectionHint")}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={actionClass("primary")}
          onClick={() => {
            resetErrorBoundary?.();
            toast.success(t("errorFallback.tryingAgain"));
          }}
          title={t("errorFallback.tryAgainTitle")}
        >
          {t("errorFallback.tryAgain")}
        </button>
        <button
          type="button"
          className={actionClass("secondary")}
          onClick={hardReload}
          title={t("errorFallback.reloadTitle")}
        >
          {t("errorFallback.reload")}
        </button>
        <button
          type="button"
          className={actionClass("secondary")}
          onClick={copyDetails}
          title={t("errorFallback.copyDetailsTitle")}
        >
          {t("errorFallback.copyDetails")}
        </button>
        <a
          className={actionClass("secondary")}
          href="https://github.com/DMNerd/tuning-visualizer/issues"
          target="_blank"
          rel="noreferrer"
          title={t("errorFallback.reportTitle")}
        >
          {t("errorFallback.report")}
        </a>
        <span className="flex-1" aria-hidden="true" />
        <button
          type="button"
          className={actionClass("dangerGhost")}
          onClick={() => {
            void factoryReset();
          }}
          title={t("errorFallback.factoryResetTitle")}
        >
          {t("errorFallback.factoryReset")}
        </button>
      </div>

      <button
        type="button"
        className={buttonClass(
          "ghost",
          "-ml-2 self-start px-2! text-[12px]! text-muted tablet:min-h-8!",
        )}
        onClick={toggleOpen}
        aria-expanded={open}
        aria-controls="error-details"
        title={
          open
            ? t("errorFallback.hideDetailsTitle")
            : t("errorFallback.showDetailsTitle")
        }
      >
        {open ? (
          <FiChevronUp aria-hidden="true" className="size-4" />
        ) : (
          <FiChevronDown aria-hidden="true" className="size-4" />
        )}
        {open ? t("errorFallback.hideDetails") : t("errorFallback.showDetails")}
      </button>

      {open && (
        <div id="error-details" className="flex flex-col gap-2">
          <p className="m-0 font-mono text-[12px] [overflow-wrap:anywhere]">
            {summary}
          </p>
          <pre className="m-0 max-h-64 overflow-auto rounded-control border border-danger-line bg-bg px-3 py-2.5 font-mono text-[12px] whitespace-pre-wrap">
            {details}
          </pre>
        </div>
      )}
    </div>
  );
}
