import i18n from "@shared/i18n";
import { resetAllStores } from "@shared/lib/resetAllStores";
import type { ConfirmOptions } from "@shared/ui/confirm";

export interface FactoryResetOptions {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  reset?: () => void;
  reload?: () => void;
  onSuccess?: () => void;
  onError?: () => void;
}

export async function performFactoryReset({
  confirm,
  reset = resetAllStores,
  reload = () => window.location.reload(),
  onSuccess,
  onError,
}: FactoryResetOptions): Promise<boolean> {
  const ok = await confirm({
    title: i18n.t("resets.clearStorageTitle"),
    message: i18n.t("resets.clearStorageMessage"),
    confirmText: i18n.t("resets.clearStorageConfirm"),
    cancelText: i18n.t("common.cancel"),
  });

  if (!ok) return false;

  try {
    reset();
    onSuccess?.();
    reload();
    return true;
  } catch {
    onError?.();
    return false;
  }
}
