import { create } from "zustand";
import i18n from "@shared/i18n";

export interface ConfirmOptions {
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  // "danger" paints the confirm button as destructive.
  tone?: "danger" | "default";
}

export interface ConfirmRequest extends Required<ConfirmOptions> {
  resolve: (value: boolean) => void;
}

export const useConfirmStore = create<{ request: ConfirmRequest | null }>(
  () => ({
    request: null,
  }),
);

// Settles the open request (if any) and closes the dialog.
export function settleConfirm(value: boolean) {
  const { request } = useConfirmStore.getState();
  if (!request) return;
  useConfirmStore.setState({ request: null });
  request.resolve(value);
}

// Shown by <ConfirmHost/>; a newer request cancels the pending one.
export function confirm({
  title = i18n.t("resets.resetAllTitle"),
  message = i18n.t("resets.resetAllMessage"),
  confirmText = i18n.t("resets.resetAllConfirm"),
  cancelText = i18n.t("common.cancel"),
  tone = "danger",
}: ConfirmOptions = {}): Promise<boolean> {
  settleConfirm(false);
  return new Promise<boolean>((resolve) => {
    useConfirmStore.setState({
      request: { title, message, confirmText, cancelText, tone, resolve },
    });
  });
}
