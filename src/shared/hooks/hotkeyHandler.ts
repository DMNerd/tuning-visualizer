import { isHotkey, type HotkeyEventLike } from "is-hotkey";
import { isTypingTarget, toHotkeyCombo } from "@shared/hooks/hotkeyUtils";
import type { Shortcut } from "@shared/hooks/hotkeys.types";

export interface ShortcutKeyEvent extends HotkeyEventLike {
  target: unknown;
  preventDefault: () => void;
}

export interface ShortcutHandlerOptions {
  enabled?: boolean;
}

type ClosestTarget = { closest: (selector: string) => unknown };

function isDialogInteractionTarget(target: unknown) {
  if (
    !target ||
    typeof (target as Partial<ClosestTarget>).closest !== "function"
  )
    return false;
  return Boolean(
    (target as ClosestTarget).closest(
      "[role='dialog'], [role='alertdialog'], .tv-modal",
    ),
  );
}

export const createShortcutHandler =
  <E extends ShortcutKeyEvent>(
    shortcuts: ReadonlyArray<Shortcut<E> | null | undefined>,
    options: ShortcutHandlerOptions = {},
  ) =>
  (event: E) => {
    const { enabled = true } = options;
    if (!enabled) return;
    if (isTypingTarget(event.target)) return;
    if (isDialogInteractionTarget(event.target)) return;

    for (const shortcut of shortcuts) {
      if (!shortcut?.combo || typeof shortcut.handler !== "function") continue;
      if (typeof shortcut.when === "function" && !shortcut.when()) continue;

      const combos: readonly string[] = Array.isArray(shortcut.combo)
        ? shortcut.combo
        : [shortcut.combo];
      if (combos.some((combo) => isHotkey(toHotkeyCombo(combo), event))) {
        event.preventDefault();
        shortcut.handler(event);
        return;
      }
    }
  };
