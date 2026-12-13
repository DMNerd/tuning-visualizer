import { lazy, useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";

import SafeLazyModal from "@shared/ui/SafeLazyModal";
import { useShellStore } from "@app/shell/useShellStore";
import type { CommandPaletteProps } from "@app/shell/palette/CommandPalette";

const loadPalette = () => import("@app/shell/palette/CommandPalette");
const CommandPalette = lazy(loadPalette);

export type CommandPaletteContainerProps = Omit<
  CommandPaletteProps,
  "onClose" | "onOpenTool"
>;

export default function CommandPaletteContainer(
  props: CommandPaletteContainerProps,
) {
  const { t } = useTranslation();
  const isOpen = useShellStore((state) => state.paletteOpen);
  const setPaletteOpen = useShellStore((state) => state.setPaletteOpen);
  const openTool = useShellStore((state) => state.openTool);
  const close = useCallback(() => setPaletteOpen(false), [setPaletteOpen]);

  // Load the chunk early so keys typed right after Ctrl+K reach the search
  // box instead of the global hotkeys.
  useEffect(() => {
    const timer = window.setTimeout(() => void loadPalette(), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <SafeLazyModal isOpen={isOpen} label={t("palette.title")}>
      <CommandPalette {...props} onClose={close} onOpenTool={openTool} />
    </SafeLazyModal>
  );
}
