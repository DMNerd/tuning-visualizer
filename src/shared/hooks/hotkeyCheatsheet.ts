import {
  buildShortcutTableFromRefs,
  FAVORITE_OPTION_HOTKEY,
} from "@shared/hooks/hotkeysTable";
import type {
  HotkeyCombo,
  ShortcutDescription,
} from "@shared/hooks/hotkeys.types";

export interface CheatsheetRow {
  descKey: string;
  alts: string[][][];
}

const KEY_LABELS: Record<string, string> = {
  shift: "Shift",
  ctrl: "Ctrl",
  meta: "Cmd",
  alt: "Alt",
  space: "Space",
  enter: "Enter",
  arrowup: "ArrowUp",
  arrowdown: "ArrowDown",
};

const toComboList = (combo: HotkeyCombo): readonly string[] =>
  typeof combo === "string" ? [combo] : combo;

// "ctrl+n" -> ["Ctrl", "N"]; a bare letter stays lowercase ("f" -> ["f"]).
export function formatCombo(combo: string): string[] {
  const parts = String(combo).split("+");
  const hasModifier = parts.length > 1;
  return parts.map((part) => {
    const lower = part.toLowerCase();
    if (KEY_LABELS[lower]) return KEY_LABELS[lower];
    if (part.length === 1) return hasModifier ? part.toUpperCase() : part;
    return part[0].toUpperCase() + part.slice(1);
  });
}

// One row per descKey, in table order. Each row's `alts` are the alternative
// bindings; each alt is a list of formatted combos, two for a "down / up"
// pair made of shortcuts sharing the descKey.
export function buildCheatsheetRows(
  shortcuts: ReadonlyArray<ShortcutDescription | null | undefined>,
): CheatsheetRow[] {
  const groups = new Map<string, (readonly string[])[]>();
  for (const shortcut of shortcuts) {
    if (!shortcut?.descKey) continue;
    let comboLists = groups.get(shortcut.descKey);
    if (!comboLists) {
      comboLists = [];
      groups.set(shortcut.descKey, comboLists);
    }
    comboLists.push(toComboList(shortcut.combo));
  }
  return [...groups].map(([descKey, comboLists]) => {
    const altCount = Math.max(...comboLists.map((list) => list.length));
    const alts = Array.from({ length: altCount }, (_, i) =>
      comboLists
        .map((list) => list[i])
        .filter(Boolean)
        .map(formatCombo),
    );
    return { descKey, alts };
  });
}

// The binding shown as key caps: the first one, or the Cmd one on Apple.
export function primaryAlt(
  row: CheatsheetRow,
  isApple: boolean,
): readonly string[][] {
  const hasCmd = (combos: string[][]) =>
    combos.some((parts) => parts.includes("Cmd"));
  const pick = isApple
    ? row.alts.find(hasCmd)
    : row.alts.find((combos) => !hasCmd(combos));
  return pick ?? row.alts[0] ?? [];
}

// Only combos and descKeys are read, so the table needs no live state.
export const CHEATSHEET_ROWS = buildCheatsheetRows([
  ...buildShortcutTableFromRefs({ current: {} }),
  FAVORITE_OPTION_HOTKEY,
]);

export const CHEATSHEET_GROUP_IDS = [
  "general",
  "practice",
  "display",
  "chordInstrument",
] as const;
export type CheatsheetGroupId = (typeof CHEATSHEET_GROUP_IDS)[number];

export interface CheatsheetGroup {
  id: CheatsheetGroupId;
  rows: CheatsheetRow[];
}

// Each group in display order. Shortcuts not listed here (e.g. newly added
// ones) land at the end of "general".
const GROUP_ORDER: Record<CheatsheetGroupId, readonly string[]> = {
  general: [
    "hotkeys.help",
    "hotkeys.fullscreen",
    "hotkeys.randomize",
    "hotkeys.palette",
  ],
  practice: ["hotkeys.metronome", "hotkeys.bpm", "hotkeys.tapTempo"],
  display: [
    "hotkeys.cycleLabels",
    "hotkeys.accidentals",
    "hotkeys.colorByDegree",
    "hotkeys.openNotes",
    "hotkeys.fretNumbers",
    "hotkeys.lefty",
    "hotkeys.dotSize",
  ],
  chordInstrument: [
    "hotkeys.chordOverlay",
    "hotkeys.hideNonChord",
    "hotkeys.strings",
    "hotkeys.frets",
    "hotkeys.newPack",
    "hotkeys.favorite",
  ],
};

function groupOf(descKey: string): CheatsheetGroupId {
  return (
    CHEATSHEET_GROUP_IDS.find((id) => GROUP_ORDER[id].includes(descKey)) ??
    "general"
  );
}

export function groupCheatsheetRows(
  rows: readonly CheatsheetRow[],
): CheatsheetGroup[] {
  return CHEATSHEET_GROUP_IDS.map((id) => {
    const order = GROUP_ORDER[id];
    const rank = (row: CheatsheetRow) => {
      const ix = order.indexOf(row.descKey);
      return ix === -1 ? order.length : ix;
    };
    return {
      id,
      rows: rows
        .filter((row) => groupOf(row.descKey) === id)
        .sort((a, b) => rank(a) - rank(b)),
    };
  }).filter((group) => group.rows.length > 0);
}

export const CHEATSHEET_GROUPS = groupCheatsheetRows(CHEATSHEET_ROWS);
