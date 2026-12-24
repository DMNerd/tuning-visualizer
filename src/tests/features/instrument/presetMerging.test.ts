import test from "node:test";
import assert from "node:assert/strict";

import { findPresetByTuning } from "@features/instrument/model/presetMerging";

const presets = {
  "Factory default": ["E", "B", "G", "D", "A", "E"],
  Styled: ["E", "B", "G", "D", "A", "D"],
  "Drop D": ["E", "B", "G", "D", "A", "D"],
  "Eb Standard": ["Eb", "Bb", "Gb", "Db", "Ab", "Eb"],
};
const meta = { "Factory default": null, Styled: { board: {} } };
const find = (tuning: string[], edo = 12) =>
  findPresetByTuning(presets, meta, tuning, edo);

void test("a tuning is matched to a preset without styling", () => {
  assert.equal(find(["E", "B", "G", "D", "A", "E"]), "Factory default");
  assert.equal(find(["E", "B", "G", "D", "A", "D"]), "Drop D");
});

void test("a tuning is matched by pitch, not spelling", () => {
  const sharps = ["D#", "A#", "F#", "C#", "G#", "D#"];
  assert.equal(find(sharps), "Eb Standard");
  assert.equal(find(sharps, 24), "Eb Standard");
});

void test("a tuning that is no preset has no name", () => {
  assert.equal(find(["D", "A", "D", "G", "B", "E"]), null);
  assert.equal(find(["E", "B", "G", "D"]), null);
});
