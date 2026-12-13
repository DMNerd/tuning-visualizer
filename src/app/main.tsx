import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { ErrorBoundary } from "react-error-boundary";
// Sets up translations; must load before any component renders
import "@shared/i18n";
import App from "./App";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "@styles/index.css";
import ErrorFallback from "@shared/ui/ErrorFallback";
import ToastProvider from "@app/providers/ToastProvider";
import { applyInitialTheme } from "@features/display/hooks/useTheme";

applyInitialTheme();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary
      fallbackRender={({ error, resetErrorBoundary }) => (
        // App (and its toaster) is unmounted here; toasts and the
        // factory-reset confirm still need a host.
        <>
          <ErrorFallback
            error={error}
            resetErrorBoundary={resetErrorBoundary}
            scope="app"
          />
          <ToastProvider />
        </>
      )}
    >
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
