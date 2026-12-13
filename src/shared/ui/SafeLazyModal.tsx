import { Suspense, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import SafeSection from "@shared/ui/SafeSection";

export interface SafeLazyModalProps {
  isOpen: boolean;
  resetKeys?: unknown[];
  label?: string;
  children?: ReactNode;
}

export default function SafeLazyModal({
  isOpen,
  resetKeys,
  label,
  children,
}: SafeLazyModalProps) {
  const { t } = useTranslation();
  if (!isOpen) return null;

  return (
    <SafeSection resetKeys={resetKeys}>
      <Suspense
        fallback={
          <div
            className="fixed inset-0 z-40 grid place-items-center bg-[rgb(0_0_0/0.5)] p-4 backdrop-blur-[3px]"
            role="status"
            aria-live="polite"
          >
            <span className="rounded-card border border-card-line bg-panel px-6 py-4 text-body text-fg shadow-[0_24px_60px_rgb(0_0_0/0.45)]">
              {t("common.loading", { what: label })}
            </span>
          </div>
        }
      >
        {children}
      </Suspense>
    </SafeSection>
  );
}
