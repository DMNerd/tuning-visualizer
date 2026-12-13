import type { ReactNode } from "react";
import { ErrorBoundary, type ErrorBoundaryProps } from "react-error-boundary";

import ErrorFallback, {
  type ErrorFallbackProps,
} from "@shared/ui/ErrorFallback";

export interface SafeSectionProps {
  children?: ReactNode;
  resetKeys?: unknown[];
  onReset?: ErrorBoundaryProps["onReset"];
  section?: ErrorFallbackProps["section"];
}

export default function SafeSection({
  children,
  resetKeys,
  onReset,
  section,
}: SafeSectionProps) {
  return (
    <ErrorBoundary
      fallbackRender={(props) => <ErrorFallback {...props} section={section} />}
      resetKeys={resetKeys}
      onReset={onReset}
    >
      {children}
    </ErrorBoundary>
  );
}
