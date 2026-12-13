import test from "node:test";
import assert from "node:assert/strict";
import { TUNINGS } from "@domain/theory/tuning";
import {
  buildLibraryCards,
  packFileName,
  stringCountsOf,
} from "@features/export/model/tuningLibrary";
import type { PresetCatalogEntry } from "@features/instrument/model/presetCatalog";
import type { TuningPack } from "@features/export/model/schema";

const entry = (
  strings: number,
  name: string,
  isCustom = false,
): PresetCatalogEntry => ({
  key: `${strings}:${name}`,
  name,
  strings,
  tuning: Array.from({ length: strings }, () => "E"),
  meta: null,
  isCustom,
});

const pack = (name: string, edo: number, strings: number): TuningPack => ({
  name,
  system: { edo },
  tuning: { strings: Array.from({ length: strings }, () => ({ note: "E" })) },
});

const catalog = [
  entry(4, "Bass"),
  entry(6, "Standard"),
  entry(6, "Mine", true),
];
const customTunings = [pack("Quarter", 24, 6), pack("Mine", 12, 6)];
const input = {
  catalog,
  customTunings,
  favoriteKeys: new Set(["6:Standard"]),
  systems: TUNINGS,
  systemId: "12-TET",
  currentStrings: 6,
};

void test("All lists the catalog and links custom entries to their pack", () => {
  const cards = buildLibraryCards({ ...input, tab: "all" });
  assert.deepEqual(
    cards.map((card) => card.key),
    ["6:Standard", "6:Mine", "4:Bass"],
  );
  assert.equal(cards[1].pack?.name, "Mine");
  assert.deepEqual(stringCountsOf(cards), [4, 6]);
});

void test("My tunings lists every custom tuning, current system first", () => {
  const cards = buildLibraryCards({ ...input, tab: "mine" });
  assert.deepEqual(
    cards.map((card) => [card.name, card.isCurrentSystem, Boolean(card.entry)]),
    [
      ["Mine", true, true],
      ["Quarter", false, false],
    ],
  );
  assert.equal(cards[1].systemLabel, "24-TET");
});

void test("Favorites keeps only starred catalog entries", () => {
  const cards = buildLibraryCards({ ...input, tab: "favorites" });
  assert.deepEqual(
    cards.map((card) => card.key),
    ["6:Standard"],
  );
});

void test("packFileName makes a safe file name", () => {
  assert.equal(packFileName("Gizz C♯ F♯ / 24"), "gizz-c-f-24.json");
  assert.equal(packFileName("   "), "tuning.json");
});
