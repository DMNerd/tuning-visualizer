import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { useResets, type Resets } from "@shared/hooks/useResets";

function renderResets(calls: unknown[][], divisions: number): Resets {
  const record =
    (name: string) =>
    (...args: unknown[]) =>
      void calls.push([name, ...args]);
  let resets: Resets | undefined;
  function Probe() {
    resets = useResets({
      system: { divisions },
      resetInstrumentPrefs: record("prefs"),
      selectFactoryPreset: record("preset"),
      setNeckFilterMode: record("filter"),
      setCapoFret: record("capo"),
      setStringMeta: record("stringMeta"),
      setBoardMeta: record("boardMeta"),
      setRoot: record("root"),
      setScale: record("scale"),
      setChordRoot: record("chordRoot"),
      setChordType: record("chordType"),
      setShowChord: record("showChord"),
      setHideNonChord: record("hideNonChord"),
    });
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  assert.ok(resets);
  return resets;
}

void test("the instrument reset restores the factory tuning and filter", () => {
  const calls: unknown[][] = [];
  renderResets(calls, 12).resetInstrumentFactory();
  assert.deepEqual(calls, [
    ["prefs", 6, 24],
    ["preset"],
    ["filter", "none"],
    ["capo", 0],
    ["stringMeta", null],
    ["boardMeta", null],
  ]);
});

void test("the instrument reset uses the tuning system's fret count", () => {
  const calls: unknown[][] = [];
  renderResets(calls, 24).resetInstrumentFactory();
  assert.deepEqual(calls[0], ["prefs", 6, 12]);
});
