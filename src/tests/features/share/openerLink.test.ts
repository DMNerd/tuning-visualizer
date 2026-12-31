import test from "node:test";
import assert from "node:assert/strict";

import { nameForPcWithDisplayAccidentals } from "@features/fretboard/hooks/usePitchMapping";
import {
  followLink,
  isSameInstrument,
  isSameSong,
  readOpenerLink,
} from "@features/share/model/openerLink";

const query = (text: string) => new URLSearchParams(text);
const context = {
  divisions: 12,
  nameForPc: (pc: number) =>
    nameForPcWithDisplayAccidentals({ divisions: 12 }, pc),
};
const shown = { songChords: ["Am", "F", "G"], chordRoot: "F", chordType: "M" };

void test("only messages with a link are read", () => {
  const type = "tuning-visualizer:link";
  assert.equal(readOpenerLink({ type, query: "cp=3" })?.get("cp"), "3");
  for (const data of [
    null,
    "cp=3",
    { type },
    { type, query: "" },
    { type, query: 3 },
    { type: "other", query: "cp=3" },
  ]) {
    assert.equal(readOpenerLink(data), null);
  }
});

void test("links are compared by instrument and by song", () => {
  const link = query("v=1&str=6&tn=E.B&chs=Am+F&cp=3");
  assert.ok(isSameInstrument(link, query("tn=E.B&v=1&str=6&cp=5&rt=C")));
  assert.ok(!isSameInstrument(link, query("v=1&str=4&tn=E.B&cp=3")));
  assert.ok(isSameSong(link, query("v=1&str=6&tn=E.B&ch=F&chs=Am+F&cp=3")));
  assert.ok(!isSameSong(link, query("v=1&str=6&tn=E.B&chs=Am+F&cp=5")));
});

void test("a missing capo and missing chords are removed", () => {
  assert.deepEqual(followLink({ root: "C" }, shown, context), {
    root: "C",
    songChords: [],
    capo: 0,
  });
});

void test("the chord on the board moves along with the song", () => {
  const chord = { root: "G#", type: "M", capoRelative: true };
  assert.deepEqual(
    followLink({ songChords: ["Cm", "Ab", "Bb"] }, shown, context).chord,
    chord,
  );
  // Another song, or a chord that is not from the song
  for (const [songChords, from] of [
    [["C", "G"], shown],
    [["C", "Dm", "G"], shown],
    [["Cm", "Ab", "Bb"], { ...shown, chordRoot: "E" }],
  ] as const) {
    assert.equal(
      followLink({ songChords: [...songChords] }, from, context).chord,
      undefined,
    );
  }
  // A chord that is picked over there wins
  const picked = { root: "G", type: "M", capoRelative: false } as const;
  assert.deepEqual(followLink({ chord: picked }, shown, context).chord, picked);
});
