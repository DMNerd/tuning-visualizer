// Characterization tests for the microtonal migration
// (docs/microtonal-migration-plan.md, step G0).
//
// They pin down what gv's theory code outputs today, so each module can be
// replaced by the microtonal fork without changing 12- and 24-TET behaviour.
// Values for other EDOs are recorded too, but they are allowed to change
// (decision D1): `edoDiffs` lists them instead of failing.
//
// Regenerate the fixture (only when a change is intended):
//   CHARACTERIZE_UPDATE=1 pnpm test src/tests/domain/theory/characterization.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { TUNINGS, findSystemByEdo } from "@domain/theory/tuning";
import { buildChordPCsFromPc, migrateChordType } from "@domain/theory/chords";
import { migrateScaleLabel, scalesForSystem } from "@domain/theory/scales";
import { formatChordSymbol, identifyChord } from "@domain/theory/chordIdentify";
import { nameToPc } from "@domain/theory/tonalAdapter";
import {
  buildNameToPcMap,
  nameForPcWithDisplayAccidentals,
  resolvePcForName,
  type PitchSystem,
} from "@features/fretboard/hooks/usePitchMapping";
import type { DisplayPrefs } from "@shared/config/appDefaults";

type NamesByKey = Record<string, string[]>;
type ParseByKey = Record<string, Record<string, number>>;
type ChordPcsByEdo = Record<string, Record<string, number[]>>;
type ScaleSnapshot = { label: string; systemId: string; pcs: number[] };

interface Snapshot {
  names: NamesByKey;
  parse: ParseByKey;
  otherEdoNames: Record<string, string[]>;
  chordPcs: ChordPcsByEdo;
  scales: ScaleSnapshot[];
  baselineScales: Record<string, Omit<ScaleSnapshot, "systemId">[]>;
  detection: Record<string, string[]>;
}

type EdoSection = "otherEdoNames" | "chordPcs" | "baselineScales";
type FixturePath = ["names", string, number];

// Test options come from the environment (node:test runs under Node)
const env = globalThis.process?.env ?? {};
const FIXTURE = new URL(
  "../../fixtures/theoryCharacterization.json",
  import.meta.url,
);
const EDOS = Array.from({ length: 68 }, (_, i) => i + 5); // 5..72
const MAIN_SYSTEMS = ["12-TET", "24-TET"];
// gv's chord types when the fixture was recorded (D5: now the theory
// engine's chord symbols, see migrateChordType)
const CHORD_TYPES = [
  "maj",
  "min",
  "dim",
  "aug",
  "sus2",
  "sus4",
  "6",
  "m6",
  "7",
  "maj7",
  "m7",
  "m7b5",
  "dim7",
  "add9",
  "neut",
  "neut7",
  "sus2↓",
  "sus4↑",
  "maj↑3",
  "min↓3",
  "quartal",
];
const ACCIDENTALS: DisplayPrefs["accidental"][] = ["sharp", "flat", "both"];
const NAMINGS: DisplayPrefs["noteNaming"][] = ["english", "german"];

// Intentional changes to 12/24-TET values: [path into the fixture, new
// value, the plan decision that allows it].
const D2 = "D2: 24-TET flat names follow one rule (Db↑ -> D↓, Eb↑ -> E↓)";
const ALLOWED_CHANGES: [FixturePath, string, string][] = [
  [["names", "24-TET/flat/english", 3], "D↓", D2],
  [["names", "24-TET/flat/english", 7], "E↓", D2],
  [["names", "24-TET/flat/german", 3], "Deh", D2],
  [["names", "24-TET/flat/german", 7], "Eeh", D2],
  [["names", "24-TET/both/english", 3], "C#↑/D↓", D2],
  [["names", "24-TET/both/english", 7], "D#↑/E↓", D2],
  [["names", "24-TET/both/german", 3], "Cisih/Deh", D2],
  [["names", "24-TET/both/german", 7], "Disih/Eeh", D2],
];

// D6: the theory engine follows Kite's notation guide (microtonal 0.3): a
// note's arrows come first (↑C), and a step with arrows is spelled with a
// plain letter where it can (24-TET C#↑ -> ↓D), so the sharp and flat views
// often agree. A 24-TET name may change only to another spelling of the
// same step.
const D6_ARROWS = /[↑↓]|ih$|eh$/i;
function respelledNames(recorded: NamesByKey, current: NamesByKey): NamesByKey {
  const allowed = structuredClone(recorded);
  for (const [key, names] of Object.entries(recorded)) {
    const [id, accidental, naming] = splitNamesKey(key);
    const system = TUNINGS[id];
    const map = buildNameToPcMap(system, naming, accidental);
    names.forEach((name, pc) => {
      const now = current[key]?.[pc];
      if (now === name || !name.split("/").some((n) => D6_ARROWS.test(n)))
        return;
      const samePc = now
        .split("/")
        .every((n) => resolvePcForName(map, n, system.divisions) === pc);
      if (samePc) allowed[key][pc] = now;
    });
  }
  return allowed;
}
// recorded chord symbols wrote arrows after the note ("A↑m7/E↑"); now the
// root and bass may be respelled, but must name the same steps, and a
// microtonal chord type may have Kite's name for the same notes ("(↓3)" is
// "~" in 24-TET)
const arrowsFirst = (symbol: string) =>
  symbol.replace(/([A-G](?:#+|b+)?)([↑↓]+)/g, "$2$1");
const NOTE = "[↑↓]*[A-G](?:#+|b+)?";
const SYMBOL = new RegExp(`^(${NOTE})(.*?)(?:/(${NOTE}))?$`);
function sameChordSymbol(now: string, recorded: string, edo: number) {
  const a = SYMBOL.exec(now);
  const b = SYMBOL.exec(arrowsFirst(recorded));
  if (!a || !b) return now === recorded;
  const pc = (name: string | undefined) => (name ? nameToPc(name, edo) : null);
  const sameType = a[2] === b[2] || sameChordType(a[2], b[2], edo);
  return sameType && pc(a[1]) === pc(b[1]) && pc(a[3]) === pc(b[3]);
}
// gv's own "quartal" was the three-note chord, now "7sus4no5"
const recordedType = (type: string) =>
  type === "quartal" ? "7sus4no5" : migrateChordType(type);
const chordNotes = (type: string, edo: number) =>
  sortedPcs(buildChordPCsFromPc(0, type, edo)).join();
const sameChordType = (now: string, recorded: string, edo: number) =>
  chordNotes(now, edo) === chordNotes(recordedType(recorded), edo);

const systemFor = (edo: number): PitchSystem => {
  const system = TUNINGS[`${edo}-TET`] ?? findSystemByEdo(TUNINGS, edo)?.system;
  assert.ok(system, `${edo}-EDO`);
  return system;
};
const sortedPcs = (set: Iterable<number>) => [...set].sort((a, b) => a - b);

function splitNamesKey(
  key: string,
): [string, DisplayPrefs["accidental"], DisplayPrefs["noteNaming"]] {
  const [id, accidental, naming] = key.split("/");
  assert.ok(
    ACCIDENTALS.some((value) => value === accidental),
    key,
  );
  assert.ok(
    NAMINGS.some((value) => value === naming),
    key,
  );
  return [
    id,
    accidental as DisplayPrefs["accidental"],
    naming as DisplayPrefs["noteNaming"],
  ];
}

function characterize(): Snapshot {
  const names: NamesByKey = {};
  const parse: ParseByKey = {};
  for (const id of MAIN_SYSTEMS) {
    const system = TUNINGS[id];
    for (const accidental of ACCIDENTALS) {
      for (const naming of NAMINGS) {
        const key = `${id}/${accidental}/${naming}`;
        names[key] = Array.from({ length: system.divisions }, (_, pc) =>
          nameForPcWithDisplayAccidentals(system, pc, accidental, naming),
        );
        parse[key] = Object.fromEntries(
          [...buildNameToPcMap(system, naming, accidental)].sort(([a], [b]) =>
            a.localeCompare(b),
          ),
        );
      }
    }
  }

  const otherEdoNames: Snapshot["otherEdoNames"] = {};
  for (const edo of EDOS) {
    if (edo === 12 || edo === 24) continue;
    const system = systemFor(edo);
    otherEdoNames[edo] = Array.from({ length: edo }, (_, pc) =>
      nameForPcWithDisplayAccidentals(system, pc, "sharp", "english"),
    );
  }

  const chordPcs: ChordPcsByEdo = {};
  for (const edo of EDOS) {
    chordPcs[edo] = Object.fromEntries(
      CHORD_TYPES.map((type) => [
        type,
        sortedPcs(buildChordPCsFromPc(0, recordedType(type), edo)),
      ]),
    );
  }

  const scales = [
    ...scalesForSystem("12-TET", 12),
    ...scalesForSystem("24-TET", 24),
  ].map(({ label, systemId, pcs }) => ({
    label,
    systemId,
    pcs,
  }));
  const baselineScales: Snapshot["baselineScales"] = {};
  for (const edo of EDOS) {
    baselineScales[edo] = scalesForSystem(`${edo}-TET`, edo).map(
      ({ label, pcs }) => ({ label, pcs }),
    );
  }

  const detection: Snapshot["detection"] = {};
  for (const edo of [12, 24]) {
    const nameForPc = (pc: number) =>
      nameForPcWithDisplayAccidentals(TUNINGS[`${edo}-TET`], pc, "sharp");
    for (const type of CHORD_TYPES) {
      for (let root = 0; root < edo; root += 1) {
        const pcs = sortedPcs(
          buildChordPCsFromPc(root, recordedType(type), edo),
        );
        // bass = root, and the chord's second tone as bass (an inversion)
        for (const bass of [root, pcs.find((pc) => pc !== root)]) {
          const key = `${edo}/${pcs.join(",")}/${bass}`;
          if (key in detection) continue;
          detection[key] = identifyChord(pcs, edo, bass).map(
            (match) =>
              `${formatChordSymbol(match, nameForPc)}:${match.appType ?? "-"}`,
          );
        }
      }
    }
  }

  return {
    names,
    parse,
    otherEdoNames,
    chordPcs,
    scales,
    baselineScales,
    detection,
  };
}

// Values for EDOs other than 12/24 that differ from the fixture.
function edoDiffs(current: Snapshot, recorded: Snapshot) {
  const diffs: {
    section: EdoSection;
    edo: string;
    before: string;
    after: string;
  }[] = [];
  const sections: EdoSection[] = [
    "otherEdoNames",
    "chordPcs",
    "baselineScales",
  ];
  for (const section of sections) {
    for (const [edo, value] of Object.entries(current[section])) {
      if (edo === "12" || edo === "24") continue;
      const before = JSON.stringify(recorded[section][edo]);
      const after = JSON.stringify(value);
      if (before !== after) diffs.push({ section, edo, before, after });
    }
  }
  return diffs;
}

// Every name that parsed before must still parse to the same pitch class
// (the parser may accept more names now).
function reparse(recordedParse: ParseByKey): ParseByKey {
  return Object.fromEntries(
    Object.entries(recordedParse).map(([key, entries]) => {
      const [id, accidental, naming] = splitNamesKey(key);
      const system = TUNINGS[id];
      const map = buildNameToPcMap(system, naming, accidental);
      return [
        key,
        Object.fromEntries(
          Object.keys(entries).map((name) => [
            name,
            resolvePcForName(map, name, system.divisions),
          ]),
        ),
      ];
    }),
  );
}

function main12And24(snapshot: Snapshot) {
  const pick = <T>(obj: Record<string, T>, keep: (key: string) => boolean) =>
    Object.fromEntries(Object.entries(obj).filter(([k]) => keep(k)));
  return {
    names: snapshot.names,
    parse: snapshot.parse,
    chordPcs: pick(snapshot.chordPcs, (edo) => edo === "12" || edo === "24"),
  };
}

const readFixture = () =>
  JSON.parse(fs.readFileSync(FIXTURE, "utf8")) as Snapshot;

function applyAllowedChanges(recorded: Snapshot): Snapshot {
  const copy = structuredClone(recorded);
  for (const [[section, key, index], value] of ALLOWED_CHANGES) {
    copy[section][key][index] = value;
  }
  return copy;
}

void test("theory outputs for 12- and 24-TET are unchanged", () => {
  const current = characterize();
  if (env.CHARACTERIZE_UPDATE) {
    fs.writeFileSync(FIXTURE, `${JSON.stringify(current, null, 1)}\n`);
    return;
  }
  const recorded = readFixture();
  const allowed = applyAllowedChanges(recorded);
  const expected = main12And24({
    ...allowed,
    names: respelledNames(allowed.names, current.names),
  });
  const actual = main12And24({
    ...current,
    parse: reparse(recorded.parse),
  });
  for (const section of Object.keys(expected) as (keyof typeof expected)[]) {
    assert.deepEqual(actual[section], expected[section], section);
  }
});

// D5: chord types are the fork's chord symbols. Detection is unchanged, but
// (D6) roots and basses may be respelled as names of the same steps. And
// the chord type a match loads into the controls is its symbol: recorded
// gv types map through migrateChordType, and chords gv didn't have ("-")
// may now be loadable. The added quartal triad (7sus4no5) and minor flat
// sixth (mb6, a major seventh from its 3rd) are one more match, and an add9
// chord over its 3rd now comes before the m7#5 with the same notes.
void test("12- and 24-TET chord detection is unchanged (D5)", () => {
  const recorded = readFixture().detection;
  const current = characterize().detection;
  for (const [key, matches] of Object.entries(recorded)) {
    const now = current[key].filter((m) => !/7sus4no5|mb6/.test(m));
    assert.equal(now.length, matches.length, key);
    const reranked = /m7#5/.test(matches[0] ?? "") && /Madd9\//.test(now[0]);
    if (reranked) now.push(...now.splice(0, 1));
    matches.forEach((match, i) => {
      const [symbol, type] = match.split(":");
      const [nowSymbol, nowType] = now[i].split(":");
      const edo = Number(key.split("/")[0]);
      assert.ok(
        sameChordSymbol(nowSymbol, symbol, edo),
        `${key}: ${nowSymbol}, recorded ${symbol}`,
      );
      if (type !== "-")
        assert.ok(
          sameChordType(nowType, type, edo),
          `${key}: ${nowType}, recorded ${type}`,
        );
    });
  }
});

// D4: scales come from the fork's dictionary under its names. Every 12/24-TET
// scale still exists under its migrated label with the same notes, except
// gv's old microtonal scales: these map to the maqam they meant, or are gone.
const D4_CHANGED = {
  "24TET Hüseyni": "Husayni: the makam has a downmajor 6th (↓6M), not 6M",
  "24TET Hijaz-ish": "Hijaz: Maqam World's hijaz (Rast on the 4th)",
  "24TET Neva (¾-sharp LT, KG style)": "Bayati: Neva uses the Uşşak scale",
  "24TET Uşak Maṣri (Hijaz on 5th)": "Bayati: the Uşşak scale",
  "24TET Neutral Heptatonic": "no maqam or makam source",
  "24TET Minor w/ Neutral 6th": "no maqam or makam source",
  "24TET Neutral Pentatonic": "no maqam or makam source",
};

void test("12- and 24-TET scales survive under their migrated labels", () => {
  const recorded = readFixture();
  for (const { label, systemId, pcs } of recorded.scales) {
    if (label in D4_CHANGED) continue;
    const edo = systemId === "24-TET" ? 24 : 12;
    const current = scalesForSystem(systemId, edo).find(
      (scale) => scale.label === migrateScaleLabel(label),
    );
    assert.deepEqual(current?.pcs, pcs, `${systemId} ${label}`);
  }
});

// Not a failure: D1 allows other EDOs to change. Run with
// CHARACTERIZE_REPORT=<file> to write the full before/after list.
void test("changes in other EDOs are reported", (t) => {
  if (env.CHARACTERIZE_UPDATE) return;
  const recorded = readFixture();
  const diffs = edoDiffs(characterize(), recorded);
  const bySection: Partial<Record<EdoSection, number>> = {};
  for (const { section } of diffs) {
    bySection[section] = (bySection[section] ?? 0) + 1;
  }
  t.diagnostic(`other-EDO changes: ${JSON.stringify(bySection)}`);
  if (env.CHARACTERIZE_REPORT) {
    fs.writeFileSync(
      env.CHARACTERIZE_REPORT,
      `${JSON.stringify(diffs, null, 1)}\n`,
    );
  }
});
