import test from "node:test";
import assert from "node:assert/strict";

import {
  chordTypeAliases,
  createPaletteSearch,
  groupPaletteItems,
  type PaletteItem,
  type PaletteKind,
} from "@app/shell/palette/paletteItems";

const item = (
  kind: PaletteKind,
  label: string,
  terms: string[] = [],
): PaletteItem => ({
  id: `${kind}:${label}`,
  kind,
  label,
  terms,
  current: false,
  run: () => {},
});

const items = [
  item("scale", "Diminished"),
  item("scale", "Dorian"),
  item("tuning", "Drop D"),
  item("chord", "Minor Seventh · m7", ["m7", ...chordTypeAliases("m7")]),
  item("tool", "Open Practice", ["Practice"]),
];

void test("an empty query lists every item in kind order", () => {
  const search = createPaletteSearch(items);
  const groups = groupPaletteItems(search(""), false);
  assert.deepEqual(
    groups.map((group) => group.kind),
    ["scale", "tuning", "chord", "tool"],
  );
  assert.equal(groups[0].items.length, 2);
});

void test("groups follow the best match", () => {
  const search = createPaletteSearch(items);
  const groups = groupPaletteItems(search("min7"), true);
  assert.equal(groups[0].kind, "chord");
  assert.equal(groups[0].items[0].label, "Minor Seventh · m7");
});

void test("search finds tunings and tools by name", () => {
  const search = createPaletteSearch(items);
  assert.equal(search("drop d")[0]?.label, "Drop D");
  assert.equal(search("practice")[0]?.kind, "tool");
});

void test("chord aliases spell out min and maj", () => {
  assert.deepEqual(chordTypeAliases("m7"), ["min7"]);
  assert.deepEqual(chordTypeAliases("maj7"), []);
  assert.deepEqual(chordTypeAliases("M"), ["maj", "major"]);
});
