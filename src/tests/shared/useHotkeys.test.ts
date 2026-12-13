import test from "node:test";
import assert from "node:assert/strict";

import { isHotkey } from "is-hotkey";

import {
  DISPLAY_DEFAULTS,
  type DisplayPrefs,
} from "@shared/config/appDefaults";
import { toHotkeyCombo } from "@shared/hooks/hotkeyUtils";
import {
  createShortcutHandler,
  type ShortcutKeyEvent,
} from "@shared/hooks/hotkeyHandler";
import { buildShortcutTableFromRefs } from "@shared/hooks/hotkeysTable";
import type {
  HotkeysLiveRef,
  HotkeysLiveState,
} from "@shared/hooks/hotkeys.types";

const KEY_CODES: Record<string, number> = {
  " ": 32,
  Enter: 13,
  ArrowDown: 40,
  ArrowUp: 38,
  F1: 112,
  "[": 219,
  "]": 221,
  "/": 191,
  "?": 191,
};

const makeKeyboardEvent = ({
  key,
  altKey = false,
  ctrlKey = false,
  metaKey = false,
  shiftKey = false,
}: {
  key: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
}) => {
  const keyCode =
    KEY_CODES[key] ?? (key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0);

  return {
    key,
    altKey,
    ctrlKey,
    metaKey,
    shiftKey,
    keyCode,
    which: keyCode,
  };
};

void test("toHotkeyCombo normalizes combo aliases to is-hotkey syntax", () => {
  assert.equal(toHotkeyCombo("meta+N"), "meta+n");
  assert.equal(toHotkeyCombo("shift+/"), "shift+/");
  assert.equal(toHotkeyCombo("spacebar"), "space");
  assert.equal(toHotkeyCombo("alt+["), "alt+[");
  assert.equal(toHotkeyCombo("cmdorctrl+n"), "mod+n");
});

void test("is-hotkey matcher is compatible with existing shortcut combos", () => {
  const cases: [string, ReturnType<typeof makeKeyboardEvent>][] = [
    ["ctrl+n", makeKeyboardEvent({ key: "n", ctrlKey: true })],
    ["meta+n", makeKeyboardEvent({ key: "n", metaKey: true })],
    ["shift+/", makeKeyboardEvent({ key: "?", shiftKey: true })],
    ["space", makeKeyboardEvent({ key: " " })],
    ["alt+[", makeKeyboardEvent({ key: "[", altKey: true })],
    ["alt+]", makeKeyboardEvent({ key: "]", altKey: true })],
    ["arrowdown", makeKeyboardEvent({ key: "ArrowDown" })],
    ["arrowup", makeKeyboardEvent({ key: "ArrowUp" })],
    ["enter", makeKeyboardEvent({ key: "Enter" })],
    ["f1", makeKeyboardEvent({ key: "F1" })],
  ];

  for (const [combo, event] of cases) {
    assert.equal(isHotkey(toHotkeyCombo(combo), event), true, combo);
  }
});

type ClosestTarget = { closest: (selector: string) => object | null };

const APP_TARGET: ClosestTarget = { closest: () => null };
const MODAL_TARGET: ClosestTarget = {
  closest: (selector) =>
    selector.includes("[role='dialog']") &&
    selector.includes("[role='alertdialog']")
      ? {}
      : null,
};

// Dispatches a keydown for `key` from `target`; returns whether it was
// preventDefault-ed.
function fireKey(
  handler: (event: ShortcutKeyEvent) => void,
  key: string,
  target: ClosestTarget = APP_TARGET,
) {
  let prevented = false;
  handler({
    ...makeKeyboardEvent({ key }),
    target,
    preventDefault: () => {
      prevented = true;
    },
  });
  return prevented;
}

// A single "f" shortcut plus a live read of how often it fired.
function countingShortcuts() {
  const counter = { calls: 0 };
  const shortcuts = [
    {
      combo: "f",
      handler: () => {
        counter.calls += 1;
      },
    },
  ];
  return { counter, shortcuts };
}

function makeLiveRef(overrides: HotkeysLiveState = {}): HotkeysLiveRef {
  return {
    current: {
      toggleFs: null,
      setDisplayPrefs: null,
      setFrets: null,
      handleStringsChange: null,
      setShowChord: null,
      setHideNonChord: null,
      strings: 6,
      frets: 24,
      onShowCheatsheet: null,
      minStrings: 4,
      maxStrings: 8,
      minFrets: 12,
      maxFrets: 30,
      minDot: 8,
      maxDot: 24,
      labelValues: [],
      onRandomizeScale: null,
      onCreateCustomPack: null,
      practiceActions: null,
      enabled: true,
      ...overrides,
    },
  };
}

void test("shortcut handler fires in normal app context", () => {
  const { counter, shortcuts } = countingShortcuts();
  const prevented = fireKey(createShortcutHandler(shortcuts), "f");

  assert.equal(counter.calls, 1);
  assert.equal(prevented, true);
});

void test("shortcut handler ignores events from dialog/modal targets", () => {
  const { counter, shortcuts } = countingShortcuts();
  const prevented = fireKey(
    createShortcutHandler(shortcuts),
    "f",
    MODAL_TARGET,
  );

  assert.equal(counter.calls, 0);
  assert.equal(prevented, false);
});

void test("shortcut handler can be globally disabled via enabled=false", () => {
  const { counter, shortcuts } = countingShortcuts();
  const handler = createShortcutHandler(shortcuts, { enabled: false });
  const prevented = fireKey(handler, "f");

  assert.equal(counter.calls, 0);
  assert.equal(prevented, false);
});

void test("hotkey table uses latest strings/frets and callbacks via refs", () => {
  const calls: [string, number][] = [];
  const liveRef = makeLiveRef({
    setFrets: (next) => calls.push(["frets", next]),
    handleStringsChange: (next) => calls.push(["strings", next]),
  });

  const shortcuts = buildShortcutTableFromRefs(liveRef);
  const handler = createShortcutHandler(shortcuts, { enabled: true });
  const fretsDownShortcut = shortcuts.find((entry) => entry.combo === "-");
  assert.ok(fretsDownShortcut);

  fireKey(handler, "]");
  fretsDownShortcut.handler();

  liveRef.current.strings = 7;
  liveRef.current.frets = 25;

  fireKey(handler, "]");
  fretsDownShortcut.handler();

  assert.deepEqual(calls, [
    ["strings", 7],
    ["frets", 23],
    ["strings", 8],
    ["frets", 24],
  ]);
});

void test("hotkey table preserves modal gating and supports updated practice actions via refs", () => {
  let initialToggleCalls = 0;
  let latestToggleCalls = 0;
  const liveRef = makeLiveRef({
    practiceActions: {
      toggleMetronome: () => {
        initialToggleCalls += 1;
      },
    },
  });

  const shortcuts = buildShortcutTableFromRefs(liveRef);
  const handler = createShortcutHandler(shortcuts, { enabled: true });

  fireKey(handler, "m", MODAL_TARGET);
  assert.equal(initialToggleCalls, 0);

  liveRef.current.practiceActions = {
    toggleMetronome: () => {
      latestToggleCalls += 1;
    },
  };
  fireKey(handler, "m");

  assert.equal(initialToggleCalls, 0);
  assert.equal(latestToggleCalls, 1);
});

void test("hotkey table lets keys pass through when their action is not wired", () => {
  const shortcuts = buildShortcutTableFromRefs(makeLiveRef());
  const handler = createShortcutHandler(shortcuts, { enabled: true });

  // makeLiveRef leaves setDisplayPrefs/setFrets/setShowChord unset.
  for (const key of ["o", "-", "c"]) {
    assert.equal(fireKey(handler, key), false, key);
  }
});

void test("accidental hotkey cycles sharp -> flat -> both -> sharp", () => {
  const state: DisplayPrefs = { ...DISPLAY_DEFAULTS, accidental: "sharp" };
  const liveRef: HotkeysLiveRef = {
    current: {
      setDisplayPrefs: (updater) => updater(state),
      minDot: 8,
      maxDot: 24,
      minStrings: 4,
      maxStrings: 8,
      minFrets: 12,
      maxFrets: 30,
    },
  };

  const shortcuts = buildShortcutTableFromRefs(liveRef);
  const toggleAccidental = shortcuts.find((entry) => entry.combo === "a");
  assert.ok(toggleAccidental);

  toggleAccidental.handler();
  assert.equal(state.accidental, "flat");
  toggleAccidental.handler();
  assert.equal(state.accidental, "both");
  toggleAccidental.handler();
  assert.equal(state.accidental, "sharp");
});
