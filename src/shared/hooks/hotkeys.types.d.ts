import type { DisplayPrefs } from "@shared/config/appDefaults";

export type HotkeyCombo = string | readonly string[];

// Invoked with no arguments; any setter or toggle qualifies.
export type HotkeyAction = ((...args: never[]) => unknown) | null;

export interface HotkeysPracticeActions {
  randomizeScaleFromHotkey?: HotkeyAction;
  toggleMetronome?: HotkeyAction;
  bpmDown?: HotkeyAction;
  bpmUp?: HotkeyAction;
  tapTempo?: HotkeyAction;
}

export type HotkeysDisplayUpdater = (draft: DisplayPrefs) => void;

export interface HotkeysLiveState {
  toggleFs?: HotkeyAction;
  setDisplayPrefs?: ((updater: HotkeysDisplayUpdater) => void) | null;
  setFrets?: ((value: number) => void) | null;
  handleStringsChange?: ((value: number) => void) | null;
  setShowChord?: HotkeyAction;
  setHideNonChord?: HotkeyAction;
  strings?: number;
  frets?: number;
  onShowCheatsheet?: HotkeyAction;
  onOpenPalette?: HotkeyAction;
  minStrings?: number;
  maxStrings?: number;
  minFrets?: number;
  maxFrets?: number;
  minDot?: number;
  maxDot?: number;
  labelValues?: readonly DisplayPrefs["show"][];
  onRandomizeScale?: HotkeyAction;
  onCreateCustomPack?: HotkeyAction;
  practiceActions?: HotkeysPracticeActions | null;
  enabled?: boolean;
}

export interface HotkeysLiveRef {
  current: HotkeysLiveState;
}

export interface Shortcut<Event = unknown> {
  combo: HotkeyCombo;
  descKey?: string;
  handler: (event?: Event) => void;
  when?: () => boolean;
}

export interface ShortcutDescription {
  combo: HotkeyCombo;
  descKey?: string;
}
