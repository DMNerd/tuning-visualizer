import test from "node:test";
import assert from "node:assert/strict";
import {
  getNeckFilterMode,
  getStringRows,
  withAddedString,
  withGermanSpelling,
  withNeckFilterMode,
  withRemovedString,
  withStringGreyBefore,
  withStringNote,
  withStringStartFret,
} from "@features/export/model/tuningPackDraft";
import { ensurePack } from "@features/export/model/tuningPackNormalization";
import { checkTuningPack } from "@features/export/model/schema";

const base = () =>
  ensurePack({
    name: "Test",
    system: { edo: 24 },
    tuning: {
      strings: [{ note: "E" }, { note: "B" }, { note: "G" }, { midi: 50 }],
    },
    meta: {},
  });

void test("string rows read stringMeta first and default greyBefore to true", () => {
  const pack = ensurePack({
    ...base(),
    tuning: { strings: [{ note: "E", startFret: 3 }, { note: "B" }] },
    meta: { stringMeta: [{ index: 1, startFret: 5, greyBefore: false }] },
  });
  assert.deepEqual(getStringRows(pack), [
    { note: "E", midi: null, startFret: 3, greyBefore: true },
    { note: "B", midi: null, startFret: 5, greyBefore: false },
  ]);
});

void test("start fret edits go to meta.stringMeta and defaults drop the entry", () => {
  const edited = withStringStartFret(base(), 2, 4);
  assert.deepEqual(edited.meta.stringMeta, [
    { index: 2, startFret: 4, greyBefore: true },
  ]);
  const grey = withStringGreyBefore(edited, 2, false);
  assert.deepEqual(grey.meta.stringMeta, [
    { index: 2, startFret: 4, greyBefore: false },
  ]);
  const reset = withStringGreyBefore(withStringStartFret(grey, 2, 0), 2, true);
  assert.equal("stringMeta" in reset.meta, false);
});

void test("removing a string shifts later stringMeta indices", () => {
  const pack = withStringStartFret(withStringStartFret(base(), 1, 2), 3, 5);
  const withFive = withAddedString(pack, "String 5");
  assert.equal(withFive.tuning.strings.length, 5);
  const removed = withRemovedString(withFive, 1);
  assert.equal(removed.tuning.strings.length, 4);
  assert.deepEqual(removed.meta.stringMeta, [
    { index: 2, startFret: 5, greyBefore: true },
  ]);
  // never below the minimum
  assert.equal(withRemovedString(base(), 0).tuning.strings.length, 4);
});

void test("picking a note replaces a MIDI-only string", () => {
  const pack = withStringNote(base(), 3, "D");
  assert.deepEqual(pack.tuning.strings[3], { note: "D" });
});

void test("neck filter mode round-trips through meta.board", () => {
  const kg = withNeckFilterMode(base(), "kg");
  assert.equal(getNeckFilterMode(kg), "kg");
  const none = withNeckFilterMode(kg, "none");
  assert.equal(getNeckFilterMode(none), "none");
  assert.equal("board" in none.meta, false);
});

void test("checkTuningPack reports one entry per rule", () => {
  const ok = checkTuningPack(base());
  assert.equal(
    ok.every((check) => check.ok),
    true,
  );

  const bad = checkTuningPack({
    name: "  ",
    system: { edo: 12.5 },
    tuning: { strings: [{ label: "x" }, { note: "E" }] },
  });
  const failed = bad.filter((check) => !check.ok).map((check) => check.id);
  assert.deepEqual(failed, ["name", "edo", "strings", "notes"]);
});

void test("switching the spelling keeps the notes the same", () => {
  const notes = (pack: ReturnType<typeof base>) =>
    getStringRows(pack).map((row) => row.note || row.midi);
  const pack = withStringNote(base(), 0, "Bb");

  const german = withGermanSpelling(pack, true);
  assert.equal(german.spelling, "de-h/b");
  assert.deepEqual(notes(german), ["B", "H", "G", 50]);
  assert.equal(withGermanSpelling(german, true), german);

  const english = withGermanSpelling(german, false);
  assert.equal("spelling" in english, false);
  assert.deepEqual(notes(english), ["Bb", "B", "G", 50]);
});
