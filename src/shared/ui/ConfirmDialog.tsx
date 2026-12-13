import { FiAlertTriangle } from "react-icons/fi";
import ModalFrame from "@shared/ui/ModalFrame";
import { buttonClass } from "@shared/ui/buttonStyles";
import { settleConfirm, useConfirmStore } from "@shared/ui/confirm";

// Renders the pending confirm() request as a "dialog" modal.
export default function ConfirmDialog() {
  const request = useConfirmStore((state) => state.request);
  if (!request) return null;
  const cancel = () => settleConfirm(false);

  return (
    <ModalFrame
      isOpen
      size="dialog"
      onClose={cancel}
      icon={<FiAlertTriangle aria-hidden="true" className="size-[18px]" />}
      title={request.title}
      summary={request.message}
      footer={
        <>
          <button
            type="button"
            className={buttonClass("secondary")}
            onClick={cancel}
          >
            {request.cancelText}
          </button>
          <button
            type="button"
            className={buttonClass(
              request.tone === "danger" ? "danger" : "primary",
            )}
            onClick={() => settleConfirm(true)}
          >
            {request.confirmText}
          </button>
        </>
      }
    />
  );
}
