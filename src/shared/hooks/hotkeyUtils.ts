const HOTKEY_ALIASES: Record<string, string> = {
  command: "meta",
  control: "ctrl",
  return: "enter",
  spacebar: "space",
  cmdorctrl: "mod",
};

type ElementLike = {
  tagName?: string;
  getAttribute?: (name: string) => string | null;
};

export const isTypingTarget = (el: unknown) => {
  if (!el || typeof el !== "object") return false;
  const target = el as ElementLike;
  const tag = target.tagName?.toLowerCase();
  const editable = target.getAttribute?.("contenteditable") === "true";
  return editable || tag === "input" || tag === "textarea" || tag === "select";
};

export const toHotkeyCombo = (combo: unknown) => {
  if (typeof combo !== "string") return "";

  return combo
    .split("+")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
    .map((part) => HOTKEY_ALIASES[part] ?? part)
    .join("+");
};
