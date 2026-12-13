import { FiLoader } from "react-icons/fi";
import { Toaster, ToastBar } from "react-hot-toast";
import ConfirmDialog from "@shared/ui/ConfirmDialog";

// Bottom-centre, clear of the transport bar. The shell raises
// --tv-transport-h in phone portrait, where the rail sits below the bar.
const CONTAINER_STYLE = {
  bottom: "calc(var(--tv-transport-h, 4.5rem) + 0.75rem)",
} as const;

const TOAST_STYLE = {
  maxWidth: "min(92vw, 560px)",
  padding: "10px 14px",
  borderRadius: "10px",
  border: "1px solid var(--control-line)",
  background: "var(--raised)",
  color: "var(--fg)",
  fontSize: "13px",
  lineHeight: "normal",
  boxShadow: "none",
} as const;

const TOAST_OPTIONS = {
  duration: 2800,
  style: TOAST_STYLE,
  error: { style: { ...TOAST_STYLE, borderColor: "var(--danger-line)" } },
} as const;

const DOT_CLASS: Record<string, string> = {
  success: "bg-success",
  error: "bg-danger-fill",
  blank: "bg-muted",
  custom: "bg-muted",
};

function ToastIcon({ type }: { type: string }) {
  if (type === "loading")
    return <FiLoader className="size-[14px] text-muted tv-u-spin" />;
  return (
    <span className={`size-2 rounded-[4px] ${DOT_CLASS[type] ?? "bg-muted"}`} />
  );
}

export default function ToastProvider() {
  return (
    <>
      <Toaster
        position="bottom-center"
        gutter={8}
        containerStyle={CONTAINER_STYLE}
        toastOptions={TOAST_OPTIONS}
      >
        {(t) => (
          <ToastBar toast={t}>
            {({ message }) => (
              <div className="flex items-center gap-2.5">
                <span
                  className="flex min-w-2 shrink-0 items-center justify-center"
                  aria-hidden="true"
                >
                  {t.icon ?? <ToastIcon type={t.type} />}
                </span>
                <div className="min-w-0 [&>div]:m-0!">{message}</div>
              </div>
            )}
          </ToastBar>
        )}
      </Toaster>
      <ConfirmDialog />
    </>
  );
}
