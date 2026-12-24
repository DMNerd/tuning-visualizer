import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { TUNINGS } from "@domain/theory/tuning";
import {
  buildNameToPcMap,
  nameForPcWithDisplayAccidentals,
  resolvePcForName,
} from "@features/fretboard/hooks/usePitchMapping";
import InstrumentControls, {
  type InstrumentControlsProps,
} from "@features/instrument/components/InstrumentControls";
import "@shared/i18n";

import {
  toGermanNoteName,
  germanToEnglishNoteName,
  renderNoteName,
  buildNoteAliases,
  englishNoteNameFromDisplay,
  toEnglishTuning,
} from "@domain/theory/notation";

void test("german note naming converts B and H correctly", () => {
  assert.equal(toGermanNoteName("Bb"), "B");
  assert.equal(toGermanNoteName("B"), "H");
  assert.equal(toGermanNoteName("A#"), "Ais");
  assert.equal(toGermanNoteName("Eb"), "Es");
});

void test("german note naming supports double accidentals", () => {
  assert.equal(toGermanNoteName("C##"), "Cisis");
  assert.equal(toGermanNoteName("Cbb"), "Ceses");
  assert.equal(toGermanNoteName("Bbb"), "Heses");
});

void test("german parsing resolves aliases back to english spellings", () => {
  assert.equal(germanToEnglishNoteName("H"), "B");
  assert.equal(germanToEnglishNoteName("B"), "Bb");
  assert.equal(germanToEnglishNoteName("Fis"), "F#");
  assert.equal(germanToEnglishNoteName("Es"), "Eb");
});

void test("german microtonal suffixes map to arrows", () => {
  assert.equal(toGermanNoteName("C↑"), "Cih");
  assert.equal(toGermanNoteName("↑C#"), "Cisih");
  // arrows after the note (gv's older names) are read too
  assert.equal(toGermanNoteName("C#↑"), "Cisih");
  assert.equal(toGermanNoteName("Db↓"), "Deseh");
  assert.equal(germanToEnglishNoteName("Hih"), "↑B");
  assert.equal(germanToEnglishNoteName("Aisih"), "↑A#");
  assert.equal(germanToEnglishNoteName("Aeh"), "↓A");
});

void test("german names keep octaves and every arrow", () => {
  assert.equal(toGermanNoteName("Bb3"), "B3");
  assert.equal(germanToEnglishNoteName("H4"), "B4");
  assert.equal(toGermanNoteName("↑↑C"), "Cihih");
  assert.equal(germanToEnglishNoteName("Cihih"), "↑↑C");
});

void test("text that isn't a note name stays as it is", () => {
  assert.equal(toGermanNoteName("N5"), "N5");
  assert.equal(germanToEnglishNoteName("C#"), "C#");
  assert.equal(germanToEnglishNoteName("40"), "40");
});

void test("renderNoteName keeps english by default and supports german", () => {
  assert.equal(renderNoteName("B"), "B");
  assert.equal(renderNoteName("B", "german"), "H");
});

void test("buildNoteAliases includes english and german variants", () => {
  const aliases = buildNoteAliases("Bb");
  assert.equal(aliases.has("Bb"), true);
  assert.equal(aliases.has("B"), true);
});

void test("buildNoteAliases includes microtonal german variants", () => {
  const aliases = buildNoteAliases("↑C#");
  assert.equal(aliases.has("↑C#"), true);
  assert.equal(aliases.has("Cisih"), true);
});

void test("a displayed name gives the English name of its note in every EDO", () => {
  for (const system of Object.values(TUNINGS)) {
    const english = buildNameToPcMap(system, "english");
    for (const naming of ["english", "german"])
      for (const accidental of ["sharp", "flat", "both"] as const)
        for (let pc = 0; pc < system.divisions; pc++) {
          const shown = nameForPcWithDisplayAccidentals(
            system,
            pc,
            accidental,
            naming,
          );
          const name = englishNoteNameFromDisplay(shown, naming);
          assert.equal(
            resolvePcForName(english, name, system.divisions),
            pc,
            `${shown} (${naming}, ${accidental}) in ${system.id}`,
          );
        }
  }
});

void test("tunings saved in German are read as German, others stay", () => {
  const read = (tuning: string) => toEnglishTuning(tuning.split(" ")).join(" ");
  assert.equal(read("E H G D A E"), "E B G D A E");
  assert.equal(read("Es B Ges Des As Es"), "Eb Bb Gb Db Ab Eb");
  assert.equal(read("E B G D A E"), "E B G D A E");
  assert.equal(read("Eb Bb Gb Db Ab Eb"), "Eb Bb Gb Db Ab Eb");
  assert.equal(read("↓E B N5 40"), "↓E B N5 40");
});

void test("tunings with numbers don't throw", () => {
  const tuning = ["H", 5, "B"] as unknown as string[];
  assert.deepEqual(toEnglishTuning(tuning), ["B", 5, "Bb"]);
  assert.equal(renderNoteName(5 as unknown as string, "german"), 5);
});

void test("the B string is offered as H in German naming", () => {
  const props = {
    state: {
      strings: 1,
      frets: 12,
      tuning: ["B"],
      systemId: "12-TET",
      selectedPreset: "",
    },
    actions: {},
    meta: {
      systems: TUNINGS,
      sysNames: Array.from({ length: 12 }, (_, pc) =>
        nameForPcWithDisplayAccidentals(
          TUNINGS["12-TET"],
          pc,
          "sharp",
          "german",
        ),
      ),
      noteNaming: "german",
      customPresetNames: [],
      presetCatalog: [],
    },
  } as unknown as InstrumentControlsProps;
  const markup = renderToStaticMarkup(createElement(InstrumentControls, props));
  assert.match(markup, /<option value="B" selected="">H<\/option>/);
  assert.match(markup, /<option value="A#">Ais<\/option>/);
});
