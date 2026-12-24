import {
  germanToEnglishNoteName,
  isGermanicSpellingMarker,
  toGermanNoteName,
} from "@domain/theory/notation";
import { isPlainObject } from "@shared/lib/object";
import { STR_MAX, STR_MIN } from "@shared/config/appDefaults";
import {
  detectNeckFilterModeFromPreset,
  NECK_FILTER_MODES,
  resolveNeckFilterModeIntentFromBoardMeta,
  type NeckFilterModeId,
} from "@domain/presets/neckFilterModes";
import type { EditorPack } from "@features/export/model/tuningPackNormalization";

// Form view of one tuning string. Start fret and greyBefore come from
// meta.stringMeta (what the app applies), falling back to the string entry.
export type PackStringRow = {
  note: string;
  midi: number | null;
  startFret: number;
  greyBefore: boolean;
};

type Entry = Record<string, unknown>;

function toEntry(value: unknown): Entry {
  if (isPlainObject(value)) return value;
  if (typeof value === "string") return { note: value };
  if (typeof value === "number") return { midi: value };
  return {};
}

function stringMetaList(pack: EditorPack): Entry[] {
  const raw = pack.meta.stringMeta;
  const list: unknown[] = Array.isArray(raw)
    ? raw
    : isPlainObject(raw)
      ? Object.values(raw)
      : [];
  return list.filter(isPlainObject);
}

function finite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function getStringRows(pack: EditorPack): PackStringRow[] {
  const metaList = stringMetaList(pack);
  return pack.tuning.strings.map((value, index) => {
    const entry = toEntry(value);
    const meta = metaList.find((item) => item.index === index);
    const greyBefore = meta?.greyBefore ?? entry.greyBefore;
    return {
      note: typeof entry.note === "string" ? entry.note : "",
      midi: finite(entry.midi),
      startFret: finite(meta?.startFret) ?? finite(entry.startFret) ?? 0,
      greyBefore: typeof greyBefore === "boolean" ? greyBefore : true,
    };
  });
}

function withStrings(pack: EditorPack, strings: unknown[]): EditorPack {
  return { ...pack, tuning: { ...pack.tuning, strings } };
}

function withStringMeta(pack: EditorPack, list: Entry[]): EditorPack {
  const meta = { ...pack.meta };
  if (list.length) {
    meta.stringMeta = [...list].sort(
      (a, b) => Number(a.index) - Number(b.index),
    );
  } else {
    delete meta.stringMeta;
  }
  return { ...pack, meta };
}

export function withName(pack: EditorPack, name: string): EditorPack {
  return { ...pack, name };
}

export function withEdo(pack: EditorPack, edo: number): EditorPack {
  return { ...pack, system: { ...pack.system, edo } };
}

// Respells the notes too, so that they stay the same ("B" is B flat in German).
export function withGermanSpelling(
  pack: EditorPack,
  enabled: boolean,
): EditorPack {
  if (isGermanicSpellingMarker(pack.spelling) === enabled) return pack;
  const respell = enabled ? toGermanNoteName : germanToEnglishNoteName;
  const strings = pack.tuning.strings.map((value) => {
    if (typeof value === "string") return respell(value);
    return isPlainObject(value) && typeof value.note === "string"
      ? { ...value, note: respell(value.note) }
      : value;
  });
  const { spelling: _spelling, ...rest } = withStrings(pack, strings);
  return enabled ? { ...rest, spelling: "de-h/b" } : rest;
}

export function getNeckFilterMode(pack: EditorPack): NeckFilterModeId {
  return (
    resolveNeckFilterModeIntentFromBoardMeta(pack.meta.board) ??
    NECK_FILTER_MODES.NONE
  );
}

export function withNeckFilterMode(
  pack: EditorPack,
  mode: NeckFilterModeId,
): EditorPack {
  const board: Entry = isPlainObject(pack.meta.board)
    ? { ...pack.meta.board }
    : {};
  // An explicit "none" is only needed to override a legacy KG/fretless shape.
  if (mode === NECK_FILTER_MODES.NONE && !detectNeckFilterModeFromPreset(board))
    delete board.neckFilterMode;
  else board.neckFilterMode = mode;
  const meta = { ...pack.meta };
  if (Object.keys(board).length) meta.board = board;
  else delete meta.board;
  return { ...pack, meta };
}

export function withStringNote(
  pack: EditorPack,
  index: number,
  note: string,
): EditorPack {
  const strings = [...pack.tuning.strings];
  const { midi: _midi, ...entry } = toEntry(strings[index]);
  strings[index] = { ...entry, note };
  return withStrings(pack, strings);
}

function withStringDisplay(
  pack: EditorPack,
  index: number,
  patch: { startFret?: number; greyBefore?: boolean },
): EditorPack {
  const row = getStringRows(pack)[index];
  if (!row) return pack;
  const list = stringMetaList(pack);
  const existing = list.find((item) => item.index === index);
  const next: Entry = {
    ...existing,
    index,
    startFret: row.startFret,
    greyBefore: row.greyBefore,
    ...patch,
  };
  const isDefault =
    next.startFret === 0 &&
    next.greyBefore === true &&
    Object.keys(next).length === 3;
  const others = list.filter((item) => item !== existing);

  // Drop the per-string copies so they can't disagree with stringMeta.
  const strings = [...pack.tuning.strings];
  const {
    startFret: _startFret,
    greyBefore: _greyBefore,
    ...entry
  } = toEntry(strings[index]);
  strings[index] = entry;

  return withStringMeta(
    withStrings(pack, strings),
    isDefault ? others : [...others, next],
  );
}

export function withStringStartFret(
  pack: EditorPack,
  index: number,
  startFret: number,
): EditorPack {
  return withStringDisplay(pack, index, {
    startFret: Math.max(0, Math.round(startFret)),
  });
}

export function withStringGreyBefore(
  pack: EditorPack,
  index: number,
  greyBefore: boolean,
): EditorPack {
  return withStringDisplay(pack, index, { greyBefore });
}

export function canAddString(pack: EditorPack): boolean {
  return pack.tuning.strings.length < STR_MAX;
}

export function canRemoveString(pack: EditorPack): boolean {
  return pack.tuning.strings.length > STR_MIN;
}

// New strings copy the last string's note.
export function withAddedString(pack: EditorPack, label: string): EditorPack {
  if (!canAddString(pack)) return pack;
  const rows = getStringRows(pack);
  const last = rows[rows.length - 1];
  const note = last?.note || "E";
  return withStrings(pack, [...pack.tuning.strings, { label, note }]);
}

export function withRemovedString(pack: EditorPack, index: number): EditorPack {
  if (!canRemoveString(pack)) return pack;
  if (index < 0 || index >= pack.tuning.strings.length) return pack;
  const strings = pack.tuning.strings.filter((_, i) => i !== index);
  const list = stringMetaList(pack)
    .filter((item) => item.index !== index)
    .map((item) =>
      typeof item.index === "number" && item.index > index
        ? { ...item, index: item.index - 1 }
        : item,
    );
  return withStringMeta(withStrings(pack, strings), list);
}
