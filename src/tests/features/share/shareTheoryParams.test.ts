import test from "node:test";
import assert from "node:assert/strict";

import { buildChordPCsFromPc } from "@domain/theory/chords";
import { scalesForSystem } from "@domain/theory/scales";
import { nameToPc } from "@domain/theory/tonalAdapter";
import { nameForPcWithDisplayAccidentals } from "@features/fretboard/hooks/usePitchMapping";
import {
  parseSharePayload,
  serializeSharePayload,
} from "@features/share/model/shareCodec";
import {
  applyShareTheory,
  parseShareTheoryParams,
  resolveShareTheory,
  resolveSongChords,
  type ShareTheoryValues,
} from "@features/share/model/shareTheoryParams";
import {
  evaluateUrlShareNoticeState,
  parseUrlShare,
} from "@features/share/model/urlShareHydration";
import { buildTheoryControlModel } from "@features/theory/model/controlModel";
import { useTheoryStore } from "@features/theory/store/useTheoryStore";
import { isRoutineToken } from "@features/training/model/routineCodec";
import type { DisplayPrefs } from "@shared/config/appDefaults";

interface Settings {
  divisions?: number;
  frets?: number;
  accidental?: DisplayPrefs["accidental"];
  noteNaming?: DisplayPrefs["noteNaming"];
}

function resolve(
  query: string,
  {
    divisions = 12,
    frets = 24,
    accidental = "sharp",
    noteNaming = "english",
  }: Settings = {},
): ShareTheoryValues {
  const params = parseShareTheoryParams(new URLSearchParams(query));
  if (!params) return {};
  return resolveShareTheory(params, {
    divisions,
    frets,
    scales: scalesForSystem(`${divisions}-TET`, divisions),
    nameForPc: (pc) =>
      nameForPcWithDisplayAccidentals(
        { divisions },
        pc,
        accidental,
        noteNaming,
      ),
  });
}

const chordOf = (symbol: string, settings?: Settings) => {
  const { chord } = resolve(`ch=${encodeURIComponent(symbol)}`, settings);
  return chord && [chord.root, chord.type];
};

void test("ch splits a chord symbol into root and type", () => {
  assert.deepEqual(chordOf("C#m7"), ["C#", "m7"]);
  assert.deepEqual(chordOf("Am7"), ["A", "m7"]);
  assert.deepEqual(chordOf("G"), ["G", "M"]);
  assert.deepEqual(chordOf("F#"), ["F#", "M"]);
  assert.deepEqual(chordOf("Bbmaj7", { accidental: "flat" }), ["Bb", "maj7"]);
});

void test("ch ignores a slash bass", () => {
  assert.deepEqual(chordOf("D/F#"), ["D", "M"]);
  assert.deepEqual(chordOf("Am7/G"), ["A", "m7"]);
});

void test("ch reads the chord types chord sheets use", () => {
  for (const type of ["m", "7", "maj7", "m7", "6", "m6", "9", "add9"]) {
    assert.ok(chordOf(`C${type}`), type);
  }
  for (const type of ["sus2", "sus4", "dim", "dim7", "m7b5", "aug", "5"]) {
    assert.ok(chordOf(`C${type}`), type);
  }
});

void test("bad values are skipped without throwing", () => {
  for (const symbol of [
    "H7",
    "xyz",
    "C#zzz",
    "/F#",
    "N.C.",
    "%",
    "D/H",
    "Cconstructor",
  ]) {
    assert.equal(chordOf(symbol), undefined, symbol);
  }
  for (const query of [
    "rt=H",
    "rt=Am",
    "rt=A/B",
    "rt=C4",
    "sc=nope",
    "sc=constructor",
    "cp=-1",
    "cp=1.5",
    "cp=2x",
    "cp=1e1",
    "cp=25",
  ]) {
    assert.deepEqual(resolve(query), {}, query);
  }
});

void test("cp accepts whole numbers up to the fret count", () => {
  assert.deepEqual(resolve("cp=0"), { capo: 0 });
  assert.deepEqual(resolve("cp=24"), { capo: 24 });
  assert.deepEqual(resolve("cp=13", { frets: 12 }), {});
});

void test("roots are spelled as the current settings spell them", () => {
  assert.deepEqual(chordOf("Bb"), ["A#", "M"]);
  assert.deepEqual(chordOf("A#", { accidental: "flat" }), ["Bb", "M"]);
  assert.deepEqual(chordOf("Bb", { accidental: "both" }), ["A#/Bb", "M"]);
  assert.equal(resolve("rt=Bb").root, "A#");
  assert.equal(resolve("rt=C%23", { divisions: 24 }).root, "C#");
  // English B is German H
  assert.equal(resolve("rt=B", { noteNaming: "german" }).root, "H");
});

void test("major and minor scales resolve in every tuning system", () => {
  const expected = {
    12: {
      major: [0, 2, 4, 5, 7, 9, 11],
      minor: [0, 2, 3, 5, 7, 8, 10],
    },
    24: {
      major: [0, 4, 8, 10, 14, 18, 22],
      minor: [0, 4, 6, 10, 14, 16, 20],
    },
  };
  for (const divisions of [12, 24] as const) {
    const scales = scalesForSystem(`${divisions}-TET`, divisions);
    for (const name of ["major", "minor"] as const) {
      for (const query of [name, name.toUpperCase()]) {
        const { scale } = resolve(`rt=A&sc=${query}`, { divisions });
        const found = scales.find(({ label }) => label === scale);
        assert.deepEqual(found?.pcs, expected[divisions][name]);
      }
    }
  }
});

void test("sc reads other scales and older labels in any letter case", () => {
  assert.equal(resolve("sc=harmonic+minor").scale, "Harmonic Minor");
  assert.equal(resolve("sc=natural+minor+(aeolian)").scale, "Minor");
});

void test("valid values are kept when others are not", () => {
  assert.deepEqual(resolve("ch=H7&rt=A&sc=nope&cp=2"), { root: "A", capo: 2 });
  assert.deepEqual(resolve("ch=Am&cp=99").chord, {
    root: "A",
    type: "m",
    capoRelative: false,
  });
});

function applyToStore(query: string) {
  const store = useTheoryStore.getState();
  let capo = 0;
  applyShareTheory(resolve(query), {
    ...store,
    setCapoFret: (fret) => {
      capo = fret;
    },
  });
  return capo;
}

void test("a chord with a capo is the shape played above it", () => {
  useTheoryStore.getState().resetTheory();
  const capoFret = applyToStore("ch=Am&cp=2");
  const theory = useTheoryStore.getState();
  assert.equal(capoFret, 2);
  assert.equal(theory.showChord, true);
  assert.equal(theory.chordCapoRelative, true);

  const chordRootIx = nameToPc(theory.chordRoot, 12) ?? NaN;
  const chordPcs = buildChordPCsFromPc(chordRootIx, theory.chordType, 12);
  const nameForPc = (pc: number) =>
    nameForPcWithDisplayAccidentals({ divisions: 12 }, pc);
  const { meta } = buildTheoryControlModel({
    system: { system: { divisions: 12 }, sysNames: [], nameForPc },
    scale: { ...theory },
    chord: {
      ...theory,
      chordRootIx,
      chordTonePcs: chordPcs,
      chordOverlayPcs: chordPcs,
    },
    randomize: { setRandomizeMode: () => {}, onRandomize: () => {} },
    capo: { capoFret },
  });
  assert.equal(meta.transposedChordRoot, "B");
  assert.deepEqual([...(meta.fretboardChordPcs ?? [])].map(nameForPc).sort(), [
    "B",
    "D",
    "F#",
  ]);
});

void test("a chord without a capo turns the capo-relative mode off", () => {
  for (const query of ["ch=Am", "ch=Am&cp=0", "ch=Am&cp=bad"]) {
    useTheoryStore.getState().setChordCapoRelative(true);
    applyToStore(query);
    assert.equal(useTheoryStore.getState().chordCapoRelative, false, query);
  }
});

void test("only what the link names is changed", () => {
  const { resetTheory, setChordCapoRelative } = useTheoryStore.getState();
  resetTheory();
  setChordCapoRelative(true);
  applyToStore("rt=A&sc=minor&cp=2");
  const theory = useTheoryStore.getState();
  assert.deepEqual([theory.root, theory.scale], ["A", "Minor"]);
  assert.deepEqual([theory.chordRoot, theory.chordType], ["C", "M"]);
  assert.equal(theory.showChord, false);
  assert.equal(theory.chordCapoRelative, true);
});

void test("chs reads the chords of a song and makes them shapes above the capo", () => {
  assert.deepEqual(resolve("chs=Am+F%23+H7+D%2FF%23&cp=3"), {
    songChords: ["Am", "F#", "D/F#"],
    capo: 3,
  });
  assert.deepEqual(resolve("chs=N.C.+xyz"), {});
  assert.equal(
    resolve(`chs=${"Am+".repeat(60)}`).songChords?.length,
    40,
    "a long song is cut",
  );

  useTheoryStore.getState().resetTheory();
  assert.equal(applyToStore("chs=Am+F&cp=3"), 3);
  const theory = useTheoryStore.getState();
  assert.deepEqual(theory.songChords, ["Am", "F"]);
  assert.equal(theory.chordCapoRelative, true);
  assert.equal(theory.showChord, false);
  theory.resetTheory();
  assert.deepEqual(useTheoryStore.getState().songChords, []);
});

void test("song chords are listed once, in the app's spelling", () => {
  const nameForPc = (pc: number) =>
    nameForPcWithDisplayAccidentals({ divisions: 12 }, pc, "flat");
  assert.deepEqual(
    resolveSongChords(["A#", "D", "D/F#", "Bb", "Em7"], {
      divisions: 12,
      nameForPc,
    }).map(({ symbol, pc }) => [symbol, pc]),
    [
      ["Bb", 10],
      ["D", 2],
      ["Em7", 4],
    ],
  );
});

const plan = (query: string) => parseUrlShare(new URLSearchParams(query));

void test("links without instrument values leave the instrument alone", () => {
  for (const query of [
    "v=1&ch=C%23m7&cp=2",
    "v=1&rt=A&sc=minor",
    "ch=Am",
    "cp=2",
    // nothing valid about the instrument
    "ch=Am&sys=bad-system",
  ]) {
    assert.equal(plan(query).instrument, null, query);
    assert.ok(plan(query).theory, query);
  }
});

void test("links with instrument values fill in the rest as before", () => {
  const link = "v=1&tn=D.A.D.G.B.E";
  const { instrument, theory } = plan(`${link}&ch=Am7&rt=A&sc=minor&cp=2`);
  assert.deepEqual(instrument, plan(link).instrument);
  assert.deepEqual(instrument, {
    systemId: "12-TET",
    strings: 6,
    frets: 24,
    tuning: ["D", "A", "D", "G", "B", "E"],
    stringMeta: null,
    boardMeta: null,
    neckFilterMode: "none",
    presetName: "",
  });
  assert.deepEqual(theory, {
    chord: "Am7",
    root: "A",
    scale: "minor",
    capo: "2",
  });
});

void test("a spelled-out default counts only next to a chord, scale or capo", () => {
  assert.equal(plan("sys=12-TET").instrument, null);
  assert.equal(plan("sys=12-TET&ch=Am").instrument?.systemId, "12-TET");
});

void test("a link with no valid value is reported as invalid", () => {
  const notice = (query: string) =>
    evaluateUrlShareNoticeState({
      hasSearch: true,
      payload: { values: resolve(query) },
    });
  assert.equal(notice("ch=H7&cp=-1"), "invalid");
  assert.equal(notice("ch=H7&cp=1"), "valid");
});

void test("links made by the app never carry chord, scale or capo", () => {
  const link = "v=1&sys=24-TET&str=7&tn=E.B.G.D.A.E.B";
  const payload = parseSharePayload(
    new URLSearchParams(`${link}&ch=Am&rt=A&sc=minor&cp=2`),
  );
  assert.ok(payload);
  assert.equal(
    serializeSharePayload(payload).toString(),
    new URLSearchParams(link).toString(),
  );
});

void test("scale roots are not mistaken for routine links", () => {
  for (const letter of "ABCDEFG") {
    for (const accidental of ["", "#", "b", "##", "bb"]) {
      assert.equal(isRoutineToken(letter + accidental), false);
    }
  }
});
