import { clamp } from "@shared/lib/math";
import {
  DOT_SIZE_DEFAULT,
  type DisplayPrefs,
} from "@shared/config/appDefaults";
import type {
  HotkeyAction,
  HotkeyCombo,
  HotkeysLiveRef,
  HotkeysLiveState,
  HotkeysPracticeActions,
  Shortcut,
  ShortcutDescription,
} from "@shared/hooks/hotkeys.types";

const ACCIDENTAL_CYCLE: readonly DisplayPrefs["accidental"][] = [
  "sharp",
  "flat",
  "both",
];

type LiveActionName = {
  [K in keyof HotkeysLiveState]-?: [HotkeyAction] extends [HotkeysLiveState[K]]
    ? K
    : never;
}[keyof HotkeysLiveState];
type PracticeActionName = keyof HotkeysPracticeActions;
type DisplayToggleKey = {
  [K in keyof DisplayPrefs]: DisplayPrefs[K] extends boolean ? K : never;
}[keyof DisplayPrefs];
type DisplayCycleKey = "show" | "accidental";
type LiveStepSetter = "setFrets" | "handleStringsChange";
type LiveNumberKey = {
  [K in keyof HotkeysLiveState]-?: HotkeysLiveState[K] extends
    | number
    | undefined
    ? K
    : never;
}[keyof HotkeysLiveState];

// Missing bounds stay NaN so clamp rejects them, as before.
const bound = (value: number | undefined) => value ?? NaN;

export function buildShortcutTableFromRefs(
  liveRef: HotkeysLiveRef,
): Shortcut[] {
  const getLive = (): HotkeysLiveState => liveRef.current || {};

  // Every shortcut is active only while the action it calls is wired up, so an
  // unwired key falls through to the browser instead of being swallowed.

  // `descKey` labels the shortcut in the cheatsheet; shortcuts sharing one
  // are shown as a "down / up" pair.

  // Calls live[name] (or live.practiceActions[name]).
  const callLive = (
    combo: HotkeyCombo,
    name: LiveActionName,
    descKey: string,
  ): Shortcut => ({
    combo,
    descKey,
    handler: () => getLive()[name]?.(),
    when: () => typeof getLive()[name] === "function",
  });
  const callPractice = (
    combo: HotkeyCombo,
    name: PracticeActionName,
    descKey: string,
  ): Shortcut => ({
    combo,
    descKey,
    handler: () => getLive().practiceActions?.[name]?.(),
    when: () => typeof getLive().practiceActions?.[name] === "function",
  });

  const updateDisplay = (
    combo: HotkeyCombo,
    descKey: string,
    update: (draft: DisplayPrefs, live: HotkeysLiveState) => void,
  ): Shortcut => ({
    combo,
    descKey,
    handler: () => {
      const live = getLive();
      live.setDisplayPrefs?.((d) => update(d, live));
    },
    when: () => typeof getLive().setDisplayPrefs === "function",
  });
  const toggleDisplay = (
    combo: HotkeyCombo,
    key: DisplayToggleKey,
    descKey: string,
  ) =>
    updateDisplay(combo, descKey, (d) => {
      d[key] = !d[key];
    });
  const cycleDisplay = <K extends DisplayCycleKey>(
    combo: HotkeyCombo,
    key: K,
    getValues: (live: HotkeysLiveState) => readonly DisplayPrefs[K][],
    descKey: string,
  ) =>
    updateDisplay(combo, descKey, (d, live) => {
      const values = getValues(live);
      if (!values.length) return;
      const ix = values.indexOf(d[key]);
      d[key] = values[(ix + 1) % values.length];
    });
  const stepDotSize = (combo: HotkeyCombo, delta: number) =>
    updateDisplay(combo, "hotkeys.dotSize", (d, live) => {
      d.dotSize = clamp(
        (d.dotSize ?? DOT_SIZE_DEFAULT) + delta,
        bound(live.minDot),
        bound(live.maxDot),
      );
    });

  // Steps live[valueKey] by delta within [live[minKey], live[maxKey]].
  const stepLive = (
    combo: HotkeyCombo,
    setterName: LiveStepSetter,
    valueKey: LiveNumberKey,
    minKey: LiveNumberKey,
    maxKey: LiveNumberKey,
    delta: number,
    descKey: string,
  ): Shortcut => ({
    combo,
    descKey,
    handler: () => {
      const live = getLive();
      live[setterName]?.(
        clamp(
          (live[valueKey] ?? 0) + delta,
          bound(live[minKey]),
          bound(live[maxKey]),
        ),
      );
    },
    when: () => typeof getLive()[setterName] === "function",
  });

  const display = [
    callLive(["F1", "shift+/", "ctrl+/"], "onShowCheatsheet", "hotkeys.help"),
    callLive(["ctrl+k", "meta+k"], "onOpenPalette", "hotkeys.palette"),
    callLive("f", "toggleFs", "hotkeys.fullscreen"),
    cycleDisplay(
      "l",
      "show",
      (live) => live.labelValues || [],
      "hotkeys.cycleLabels",
    ),
    toggleDisplay("o", "showOpen", "hotkeys.openNotes"),
    toggleDisplay("n", "showFretNums", "hotkeys.fretNumbers"),
    toggleDisplay("d", "colorByDegree", "hotkeys.colorByDegree"),
    cycleDisplay(
      "a",
      "accidental",
      () => ACCIDENTAL_CYCLE,
      "hotkeys.accidentals",
    ),
    toggleDisplay("g", "lefty", "hotkeys.lefty"),
    stepDotSize(",", -1),
    stepDotSize(".", 1),
  ];

  const instrument = [
    callLive("c", "setShowChord", "hotkeys.chordOverlay"),
    callLive("h", "setHideNonChord", "hotkeys.hideNonChord"),
    stepLive(
      "[",
      "handleStringsChange",
      "strings",
      "minStrings",
      "maxStrings",
      -1,
      "hotkeys.strings",
    ),
    stepLive(
      "]",
      "handleStringsChange",
      "strings",
      "minStrings",
      "maxStrings",
      1,
      "hotkeys.strings",
    ),
    stepLive(
      "-",
      "setFrets",
      "frets",
      "minFrets",
      "maxFrets",
      -1,
      "hotkeys.frets",
    ),
    stepLive(
      "=",
      "setFrets",
      "frets",
      "minFrets",
      "maxFrets",
      1,
      "hotkeys.frets",
    ),
  ];

  const practice: Shortcut[] = [
    {
      // Prefer the practice-panel randomizer; fall back to the app-level one.
      combo: "r",
      descKey: "hotkeys.randomize",
      handler: () => {
        const live = getLive();
        if (
          typeof live.practiceActions?.randomizeScaleFromHotkey === "function"
        ) {
          live.practiceActions.randomizeScaleFromHotkey();
          return;
        }
        live.onRandomizeScale?.();
      },
      when: () => {
        const live = getLive();
        return (
          typeof live.practiceActions?.randomizeScaleFromHotkey ===
            "function" || typeof live.onRandomizeScale === "function"
        );
      },
    },
    callPractice(["space", "m"], "toggleMetronome", "hotkeys.metronome"),
    callPractice(["arrowdown", "alt+["], "bpmDown", "hotkeys.bpm"),
    callPractice(["arrowup", "alt+]"], "bpmUp", "hotkeys.bpm"),
    callPractice(["t", "enter"], "tapTempo", "hotkeys.tapTempo"),
  ];

  const tuningPacks = [
    callLive(["ctrl+n", "meta+n"], "onCreateCustomPack", "hotkeys.newPack"),
  ];

  return [...display, ...instrument, ...practice, ...tuningPacks];
}

// Handled by the dropdown input itself rather than the global handler, so
// it's listed here only for the cheatsheet.
export const FAVORITE_OPTION_HOTKEY: ShortcutDescription = {
  combo: ["ctrl+d", "meta+d"],
  descKey: "hotkeys.favorite",
};
