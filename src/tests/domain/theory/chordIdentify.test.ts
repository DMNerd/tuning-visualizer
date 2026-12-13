import test from "node:test";
import assert from "node:assert/strict";

import {
  formatChordName,
  formatChordSymbol,
  identifyChord,
  type ChordMatch,
} from "@domain/theory/chordIdentify";

const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const nameForPc = (pc: number) => NAMES[pc];
const pcs = (...names: string[]) => names.map((n) => NAMES.indexOf(n));
const symbols = (matches: ChordMatch[]) =>
  matches.map((m) => formatChordSymbol(m, nameForPc));

void test("identifyChord names basic triads in root position", () => {
  assert.equal(symbols(identifyChord(pcs("C", "E", "G"), 12))[0], "C");
  assert.equal(symbols(identifyChord(pcs("A", "C", "E"), 12))[0], "Am");
  assert.equal(symbols(identifyChord(pcs("B", "D", "F"), 12))[0], "Bdim");
});

void test("identifyChord uses the first pick as bass and prefers common chords", () => {
  // E C G is a first-inversion C major, not the rare "Em#5"
  const [best] = identifyChord(pcs("E", "C", "G"), 12);
  assert.equal(formatChordSymbol(best, nameForPc), "C/E");
  assert.equal(formatChordName(best, nameForPc), "C major, over E");
});

void test("identifyChord honours an explicit bass", () => {
  const [best] = identifyChord(pcs("C", "E", "G"), 12, NAMES.indexOf("G"));
  assert.equal(formatChordSymbol(best, nameForPc), "C/G");
});

void test("identifyChord lists alternate interpretations of ambiguous sets", () => {
  const found = symbols(identifyChord(pcs("C", "E", "G", "A"), 12));
  assert.equal(found[0], "C6");
  assert.ok(found.includes("Am7/C"));

  const fromA = symbols(identifyChord(pcs("A", "C", "E", "G"), 12));
  assert.equal(fromA[0], "Am7");
  assert.ok(fromA.includes("C6/A"));
});

void test("identifyChord maps library chords back to app chord types", () => {
  const [best] = identifyChord(pcs("G", "B", "D", "F"), 12);
  assert.equal(best.appType, "7");
  const [ninth] = identifyChord(pcs("G", "B", "D", "F", "A"), 12);
  assert.equal(formatChordSymbol(ninth, nameForPc), "G9");
  // every chord type of the theory engine can be loaded
  assert.equal(ninth.appType, "9");
  // inversions map to the type of their own root
  const [firstInversion] = identifyChord(pcs("E", "C", "G"), 12);
  assert.equal(firstInversion.appType, "M");
});

void test("identifyChord names voicings without the fifth", () => {
  const [best] = identifyChord(pcs("C", "E", "A#"), 12);
  assert.equal(formatChordSymbol(best, nameForPc), "C7no5");
});

void test("identifyChord recognises power chords and rejects bare intervals", () => {
  assert.equal(symbols(identifyChord(pcs("E", "B"), 12))[0], "E5");
  assert.deepEqual(identifyChord(pcs("C", "E"), 12), []);
  assert.deepEqual(identifyChord(pcs("C"), 12), []);
});

void test("identifyChord dedupes and wraps pitch classes", () => {
  const [best] = identifyChord([0, 12, 4, 7, -5], 12);
  assert.equal(formatChordSymbol(best, nameForPc), "C");
});

void test("identifyChord finds microtonal chords in 24-EDO", () => {
  const names24 = (pc: number) => `pc${pc}`;
  const [neutral] = identifyChord([0, 7, 14], 24);
  // a sharp is two steps: the neutral triad is mid (Kite's notation)
  assert.equal(neutral.appType, "~");
  assert.equal(formatChordSymbol(neutral, names24), "pc0~");
  assert.equal(neutral.name, "mid");
  assert.equal(identifyChord([0, 7, 14, 20], 24)[0].appType, "~,7");
  assert.equal(identifyChord([0, 9, 14], 24)[0].appType, "↑");
  assert.equal(identifyChord([0, 5, 14], 24)[0].appType, "↓m");
  const [major] = identifyChord([0, 8, 14], 24);
  assert.equal(major.appType, "M");
});

void test("identifyChord does not report microtonal chords in 12-EDO", () => {
  const found = identifyChord(pcs("C", "E", "G"), 12);
  assert.ok(found.every((m) => !/[↑↓]/.test(m.id)));
});

void test("identifyChord works in other EDOs", () => {
  // 19-EDO major triad: 0, 6, 11
  const [best] = identifyChord([0, 6, 11], 19);
  assert.equal(best.suffix, "");
  assert.equal(best.appType, "M");
  // 31-EDO neutral triad: 0, 9, 18
  const [neutral] = identifyChord([0, 9, 18], 31);
  assert.equal(neutral.id, "~");
});

void test("identifyChord names harmonic chords built for the EDO", () => {
  // 4:5:6:7 in 19-EDO (C E G Bbb) and 72-EDO (C E↓ G Bb↓↓)
  for (const [steps, edo] of [
    [[0, 6, 11, 15], 19],
    [[0, 23, 42, 58], 72],
  ] as const) {
    const [best] = identifyChord(steps, edo);
    assert.equal(best.id, "har7", `${edo}-EDO`);
    assert.equal(best.name, "harmonic seventh");
  }
});

void test("identifyChord rejects invalid divisions", () => {
  assert.deepEqual(identifyChord([0, 4, 7], 0), []);
  assert.deepEqual(identifyChord([0, 4, 7], 12.5), []);
});

void test("identifyChord spells each chord tone as an interval above the root", () => {
  const [neutral] = identifyChord([0, 7, 14], 24);
  assert.deepEqual(neutral.degrees, { 0: "1P", 7: "3~", 14: "5P" });
  const [firstInversion] = identifyChord(pcs("E", "C", "G"), 12);
  assert.deepEqual(firstInversion.degrees, { 0: "1P", 4: "3M", 7: "5P" });
});
