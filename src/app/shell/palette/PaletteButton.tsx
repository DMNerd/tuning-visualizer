import { useTranslation } from "react-i18next";

import { focusVisibleRing } from "@app/shell/stageStyles";
import { useShellStore } from "@app/shell/useShellStore";

const isApple =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/.test(navigator.platform);
// Key names; not translated
const SHORTCUT_HINT = isApple ? "⌘K" : "Ctrl K";
const ARIA_SHORTCUT = isApple ? "Meta+K" : "Control+K";

export default function PaletteButton() {
  const { t } = useTranslation();
  const setPaletteOpen = useShellStore((state) => state.setPaletteOpen);

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-keyshortcuts={ARIA_SHORTCUT}
      aria-label={t("palette.open")}
      title={`${t("palette.open")} (${SHORTCUT_HINT})`}
      onClick={() => setPaletteOpen(true)}
      className={`inline-flex h-[34px] min-w-60 shrink-0 cursor-pointer items-center justify-start gap-2.5 rounded-control border border-control-line bg-bg px-3 font-sans text-body text-muted transition-colors duration-200 hover:text-fg ${focusVisibleRing}`}
    >
      <span>{t("palette.open")}</span>
      <kbd className="ml-auto rounded-[4px] border border-control-line px-1.5 py-0.5 font-mono text-[11px]">
        {SHORTCUT_HINT}
      </kbd>
    </button>
  );
}
