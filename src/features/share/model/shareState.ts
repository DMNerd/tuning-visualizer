import {
  coerceNeckFilterMode,
  NECK_FILTER_MODES,
  type NeckFilterModeId,
} from "@domain/presets/neckFilterModes";

export type PlainSerializable =
  | string
  | number
  | boolean
  | null
  | PlainSerializable[]
  | { [key: string]: PlainSerializable };

export interface RawShareStateInput {
  systemId?: string | null;
  strings?: number | null;
  frets?: number | null;
  tuning?: unknown[] | null;
  stringMeta?: unknown;
  boardMeta?: unknown;
  neckFilterMode?: unknown;
  selectedPreset?: string | null;
  customTunings?: unknown[] | null;
}

export interface RawShareInstrumentState {
  strings?: number;
  frets?: number;
  tuning?: unknown[];
  stringMeta?: unknown;
  boardMeta?: unknown;
  neckFilterMode?: NeckFilterModeId;
}

export interface RawShareInstrument {
  instrumentState: RawShareInstrumentState;
  presets: { selectedPreset?: string };
  customTunings?: unknown[];
}

export interface RawShareState {
  theory: { system: { systemId?: string } };
  instrument: RawShareInstrument;
}

function isDefined<T>(value: T | undefined): value is T {
  return typeof value !== "undefined";
}

function hasDefinedEntry<T>(
  entry: [string, T | undefined],
): entry is [string, T] {
  return typeof entry[1] !== "undefined";
}

function toPlainSerializable(value: unknown): PlainSerializable | undefined {
  if (value === null) return null;

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((entry) => toPlainSerializable(entry)).filter(isDefined);
  }

  if (typeof value !== "object") {
    return undefined;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (value instanceof Set) {
    return Array.from(value, (entry) => toPlainSerializable(entry)).filter(
      isDefined,
    );
  }

  if (value instanceof Map) {
    return Object.fromEntries(
      Array.from(
        value.entries(),
        ([key, entry]): [string, PlainSerializable | undefined] => [
          String(key),
          toPlainSerializable(entry),
        ],
      ).filter(hasDefinedEntry),
    );
  }

  return Object.fromEntries(
    Object.entries(value)
      .map(([key, entry]): [string, PlainSerializable | undefined] => [
        key,
        toPlainSerializable(entry),
      ])
      .filter(hasDefinedEntry),
  );
}

function normalizeNumber(
  value: unknown,
  fallback: number | undefined = 0,
): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

// Built from selected domain slices; no deep serialization here so the
// panel-model state stays cheap and stable.
export function buildRawShareState({
  systemId,
  strings,
  frets,
  tuning,
  stringMeta,
  boardMeta,
  neckFilterMode,
  selectedPreset,
  customTunings,
}: RawShareStateInput): RawShareState {
  const coercedNeckFilterMode = coerceNeckFilterMode(neckFilterMode);

  return {
    theory: {
      system: {
        systemId: typeof systemId === "string" ? systemId : undefined,
      },
    },
    instrument: {
      instrumentState: {
        strings: normalizeNumber(strings, undefined),
        frets: normalizeNumber(frets, undefined),
        tuning: Array.isArray(tuning) ? tuning : undefined,
        stringMeta,
        boardMeta,
        neckFilterMode:
          coercedNeckFilterMode === NECK_FILTER_MODES.NONE
            ? undefined
            : coercedNeckFilterMode,
      },
      presets: {
        selectedPreset:
          typeof selectedPreset === "string" ? selectedPreset : undefined,
      },
      customTunings: Array.isArray(customTunings) ? customTunings : undefined,
    },
  };
}

export function serializeShareState(
  rawShareState: RawShareState | null | undefined,
) {
  const state: Partial<RawShareState> = rawShareState || {};
  const instrument: Partial<RawShareInstrument> = state.instrument || {};
  const instrumentState: RawShareInstrumentState =
    instrument.instrumentState || {};

  return {
    ...state,
    instrument: {
      ...instrument,
      instrumentState: {
        ...instrumentState,
        tuning: Array.isArray(instrumentState.tuning)
          ? toPlainSerializable(instrumentState.tuning)
          : undefined,
        stringMeta: toPlainSerializable(instrumentState.stringMeta),
        boardMeta: toPlainSerializable(instrumentState.boardMeta),
      },
      customTunings: Array.isArray(instrument.customTunings)
        ? toPlainSerializable(instrument.customTunings)
        : undefined,
    },
  };
}
