declare module "is-hotkey" {
  export interface HotkeyEventLike {
    key: string;
    which?: number;
    keyCode?: number;
    altKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
  }

  export interface HotkeyOptions {
    byKey?: boolean;
  }

  export function isHotkey(
    hotkey: string | readonly string[],
    event: HotkeyEventLike,
  ): boolean;
  export function isHotkey(
    hotkey: string | readonly string[],
    options: HotkeyOptions,
    event: HotkeyEventLike,
  ): boolean;
  export function isHotkey(
    hotkey: string | readonly string[],
    options?: HotkeyOptions,
  ): (event: HotkeyEventLike) => boolean;

  export function isCodeHotkey(
    hotkey: string | readonly string[],
    event: HotkeyEventLike,
  ): boolean;
  export function isKeyHotkey(
    hotkey: string | readonly string[],
    event: HotkeyEventLike,
  ): boolean;

  export default isHotkey;
}
