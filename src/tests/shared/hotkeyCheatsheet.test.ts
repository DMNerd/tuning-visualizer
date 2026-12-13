import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  CHEATSHEET_GROUPS,
  CHEATSHEET_ROWS,
  formatCombo,
  groupCheatsheetRows,
  primaryAlt,
  type CheatsheetRow,
} from "@shared/hooks/hotkeyCheatsheet";
import { buildShortcutTableFromRefs } from "@shared/hooks/hotkeysTable";

const parsedEn: unknown = JSON.parse(
  readFileSync(
    join(import.meta.dirname, "../../shared/i18n/locales/en.json"),
    "utf-8",
  ),
);
const en = parsedEn as Record<string, Record<string, unknown> | undefined>;

// Rows in the cheatsheet's "a / b • c" notation.
const asText = ({ alts }: CheatsheetRow) =>
  alts
    .map((combos) => combos.map((parts) => parts.join("+")).join(" / "))
    .join(" • ");

void test("formatCombo labels modifiers and named keys", () => {
  assert.deepEqual(formatCombo("f"), ["f"]);
  assert.deepEqual(formatCombo("ctrl+n"), ["Ctrl", "N"]);
  assert.deepEqual(formatCombo("meta+d"), ["Cmd", "D"]);
  assert.deepEqual(formatCombo("shift+/"), ["Shift", "/"]);
  assert.deepEqual(formatCombo("arrowdown"), ["ArrowDown"]);
  assert.deepEqual(formatCombo("F1"), ["F1"]);
});

void test("cheatsheet rows are built from the hotkey table", () => {
  const rows = Object.fromEntries(
    CHEATSHEET_ROWS.map((row) => [row.descKey, asText(row)]),
  );
  assert.deepEqual(rows, {
    "hotkeys.help": "F1 • Shift+/ • Ctrl+/",
    "hotkeys.palette": "Ctrl+K • Cmd+K",
    "hotkeys.fullscreen": "f",
    "hotkeys.cycleLabels": "l",
    "hotkeys.openNotes": "o",
    "hotkeys.fretNumbers": "n",
    "hotkeys.colorByDegree": "d",
    "hotkeys.accidentals": "a",
    "hotkeys.lefty": "g",
    "hotkeys.dotSize": ", / .",
    "hotkeys.chordOverlay": "c",
    "hotkeys.hideNonChord": "h",
    "hotkeys.strings": "[ / ]",
    "hotkeys.frets": "- / =",
    "hotkeys.randomize": "r",
    "hotkeys.metronome": "Space • m",
    "hotkeys.bpm": "ArrowDown / ArrowUp • Alt+[ / Alt+]",
    "hotkeys.tapTempo": "t • Enter",
    "hotkeys.newPack": "Ctrl+N • Cmd+N",
    "hotkeys.favorite": "Ctrl+D • Cmd+D",
  });
});

void test("every hotkey has a cheatsheet description in en.json", () => {
  for (const { combo, descKey } of buildShortcutTableFromRefs({
    current: {},
  })) {
    assert.ok(descKey, `no descKey for ${String(combo)}`);
    const [ns, key] = descKey.split(".");
    assert.equal(typeof en[ns]?.[key], "string", `missing ${descKey}`);
  }
});

void test("cheatsheet groups cover every row and default to general", () => {
  const grouped = CHEATSHEET_GROUPS.flatMap((group) =>
    group.rows.map((row) => row.descKey),
  );
  assert.deepEqual(
    [...grouped].sort(),
    CHEATSHEET_ROWS.map((row) => row.descKey).sort(),
  );
  const [general] = groupCheatsheetRows([
    { descKey: "hotkeys.somethingNew", alts: [[["k"]]] },
  ]);
  assert.equal(general.id, "general");
});

void test("primaryAlt shows one binding, Cmd on Apple and Ctrl elsewhere", () => {
  const byKey = Object.fromEntries(
    CHEATSHEET_ROWS.map((row) => [row.descKey, row]),
  );
  const shown = (descKey: string, isApple: boolean) =>
    primaryAlt(byKey[descKey], isApple)
      .map((parts) => parts.join("+"))
      .join(" / ");
  assert.equal(shown("hotkeys.help", false), "F1");
  assert.equal(shown("hotkeys.palette", true), "Cmd+K");
  assert.equal(shown("hotkeys.palette", false), "Ctrl+K");
  assert.equal(shown("hotkeys.bpm", true), "ArrowDown / ArrowUp");
  assert.equal(shown("hotkeys.metronome", true), "Space");
});
