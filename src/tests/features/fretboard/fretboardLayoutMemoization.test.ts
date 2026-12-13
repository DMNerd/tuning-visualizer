import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  useFretboardLayout,
  type FretboardLayoutInput,
} from "@features/fretboard/hooks/useFretboardLayout";
import type { StringMeta } from "@domain/meta/meta";
import "@shared/i18n";

interface LayoutSnapshot {
  startFret: number;
  stringStartX: number;
  openX: number;
  fretDelta: number;
}

function LayoutProbe(props: FretboardLayoutInput) {
  const layout = useFretboardLayout(props);
  const snapshot = JSON.stringify({
    startFret: layout.startFretFor(0),
    stringStartX: layout.stringStartX(0),
    openX: layout.openXForString(0),
    fretDelta: layout.wireX(2) - layout.wireX(1),
  });

  return React.createElement("div", { "data-layout-snapshot": snapshot }, null);
}

function renderLayoutSnapshot(
  stringMeta: StringMeta[] | null,
  dotSize = 14,
): LayoutSnapshot {
  const markup = renderToStaticMarkup(
    React.createElement(LayoutProbe, {
      frets: 12,
      strings: 1,
      dotSize,
      stringMeta,
    }),
  );

  const payload = markup.match(/data-layout-snapshot="([^"]+)"/)?.[1];
  assert.ok(payload, "expected JSON payload from LayoutProbe");
  const decoded = payload
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&");
  const parsed: unknown = JSON.parse(decoded);
  return parsed as LayoutSnapshot;
}

void test("layout values update immediately when stringMeta changes", () => {
  const baseline = renderLayoutSnapshot(null);
  const shifted = renderLayoutSnapshot([{ index: 0, startFret: 3 }]);

  assert.equal(baseline.startFret, 0);
  assert.equal(shifted.startFret, 3);

  // start fret > 0 should move the string start and open-note position rightward.
  assert.ok(shifted.stringStartX > baseline.stringStartX);
  assert.ok(shifted.openX > baseline.openX);
});

void test("useFretboardLayout derives metaByIndex during render via useMemo", () => {
  const hookPath = path.resolve(
    "src/features/fretboard/hooks/useFretboardLayout.ts",
  );
  const source = fs.readFileSync(hookPath, "utf8");

  assert.match(
    source,
    /const metaByIndex = useMemo\(\(\) => toStringMetaMap\(stringMeta\), \[stringMeta\]\);/,
  );
  assert.doesNotMatch(source, /useEffect\(/);
  assert.doesNotMatch(source, /useState\(/);
});

void test("dot size scales equal fret spacing", () => {
  const compact = renderLayoutSnapshot(null, 10);
  const roomy = renderLayoutSnapshot(null, 22);

  assert.ok(roomy.fretDelta > compact.fretDelta);
});
