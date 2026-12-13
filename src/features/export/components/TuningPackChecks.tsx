import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { STR_MAX, STR_MIN } from "@shared/config/appDefaults";
import type {
  TuningPackCheck,
  TuningPackCheckId,
} from "@features/export/model/schema";

export type TuningPackChecksProps = {
  checks: readonly TuningPackCheck[];
  stringCount: number;
};

// The pack rules as a live pass/fail list.
export default function TuningPackChecks({
  checks,
  stringCount,
}: TuningPackChecksProps) {
  const { t } = useTranslation();
  const labels: Record<TuningPackCheckId, string> = {
    name: t("editor.checkName"),
    edo: t("editor.checkEdo"),
    strings: t("editor.checkStrings", {
      count: stringCount,
      min: STR_MIN,
      max: STR_MAX,
    }),
    notes: t("editor.checkNotes"),
    other: t("editor.checkOther"),
  };

  return (
    <ul className="m-0 grid list-none gap-2 p-0">
      {checks
        .filter((check) => check.id !== "other" || !check.ok)
        .map((check) => (
          <li
            key={check.id}
            className="flex items-start gap-2.5 text-[12.5px] leading-[1.4]"
          >
            <span
              aria-hidden="true"
              className={clsx(
                "grid size-[18px] shrink-0 place-items-center rounded-full text-[11px] font-bold",
                check.ok
                  ? "bg-success-tint text-success"
                  : "bg-danger-tint text-danger",
              )}
            >
              {check.ok ? "✓" : "✕"}
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-fg">
                <span className="sr-only">
                  {check.ok ? t("editor.checkPassed") : t("editor.checkFailed")}
                </span>
                {labels[check.id]}
              </span>
              {/* The other rules' labels already say what's wrong */}
              {(check.id === "other" ? check.messages : []).map((message) => (
                <span key={message} className="text-danger">
                  {message}
                </span>
              ))}
            </span>
          </li>
        ))}
    </ul>
  );
}
