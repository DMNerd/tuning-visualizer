import {
  normalizePresetMeta,
  type BoardMeta,
  type StringMeta,
} from "@domain/meta/meta";
import { toEnglishTuning } from "@domain/theory/notation";
import { isPlainObject } from "@shared/lib/object";
import { isReadonlyArray } from "@shared/lib/isReadonlyArray";

// Resolution of a (systemId, string count)'s default tuning from the user's
// saved defaults, the per-system factory table, and the 12-TET table.

type NormalizedPresetMeta = NonNullable<ReturnType<typeof normalizePresetMeta>>;

export type DefaultTuningTable = Readonly<
  Partial<Record<string, Readonly<Partial<Record<number, readonly string[]>>>>>
>;

export type SavedDefaultEntry = {
  tuning: string[];
  meta?: NormalizedPresetMeta;
};

export type NormalizedSavedEntry = {
  tuning: readonly string[] | null;
  meta: NormalizedPresetMeta | null;
};

function isNonEmptyArray<T>(
  value: readonly T[] | null | undefined,
): value is readonly T[] {
  return Array.isArray(value) && value.length > 0;
}

export function defaultTuningKey(systemId: string, strings: number): string {
  return `${systemId}:${strings}`;
}

// Saved entries are either a bare tuning array (legacy) or { tuning, meta }.
export function normalizeSavedEntry(raw: unknown): NormalizedSavedEntry {
  if (isReadonlyArray<string>(raw)) {
    return { tuning: toEnglishTuning(raw), meta: null };
  }
  if (isPlainObject(raw)) {
    const tuning = isReadonlyArray<string>(raw.tuning) ? raw.tuning : null;
    const meta = normalizePresetMeta(raw.meta, { stringMetaFormat: "array" });
    if (isNonEmptyArray(tuning)) {
      return { tuning: toEnglishTuning(tuning), meta };
    }
  }
  return { tuning: null, meta: null };
}

function copyOrEmpty(tuning: readonly string[] | null | undefined): string[] {
  return isReadonlyArray<string>(tuning) ? tuning.slice() : [];
}

// System table, then the user's saved tuning, then the 12-TET table.
export function resolveFactoryDefault(
  defaultTunings: DefaultTuningTable | null | undefined,
  systemId: string,
  strings: number,
  saved: readonly string[] | null,
): string[] {
  const systemDefaults = defaultTunings?.[systemId]?.[strings];
  if (isNonEmptyArray(systemDefaults)) return systemDefaults.slice();
  if (isNonEmptyArray(saved)) return saved.slice();
  const twelveTetFallback = defaultTunings?.["12-TET"]?.[strings];
  if (isNonEmptyArray(twelveTetFallback)) return twelveTetFallback.slice();
  return copyOrEmpty(saved);
}

// Saved tuning for that count, then system table, then 12-TET table, then the
// current tuning if it already has that many strings.
export function resolveDefaultForCount({
  userDefaultTuningMap,
  defaultTunings,
  systemId,
  count,
  tuning,
}: {
  userDefaultTuningMap: Readonly<Record<string, unknown>> | null | undefined;
  defaultTunings: DefaultTuningTable | null | undefined;
  systemId: string;
  count: number;
  tuning: readonly string[] | null | undefined;
}): string[] {
  const saved = normalizeSavedEntry(
    userDefaultTuningMap?.[defaultTuningKey(systemId, count)],
  ).tuning;
  if (isNonEmptyArray(saved)) return saved.slice();
  const systemDefaults = defaultTunings?.[systemId]?.[count];
  if (isNonEmptyArray(systemDefaults)) return systemDefaults.slice();
  const fallbackDefaults = defaultTunings?.["12-TET"]?.[count];
  if (isNonEmptyArray(fallbackDefaults)) return fallbackDefaults.slice();
  if (isReadonlyArray<string>(tuning) && tuning.length === count)
    return tuning.slice();
  return [];
}

export function isSameTuning(
  tuning: readonly string[],
  reference: readonly string[] | null | undefined,
): boolean {
  return (
    Array.isArray(reference) &&
    tuning.length === reference.length &&
    tuning.every((value, index) => value === reference[index])
  );
}

export function buildSavedDefaultEntry(
  tuning: readonly string[] | null | undefined,
  stringMeta: StringMeta[] | null | undefined,
  boardMeta: BoardMeta | null | undefined,
): SavedDefaultEntry {
  const metaInput = {
    ...(isNonEmptyArray(stringMeta) ? { stringMeta } : {}),
    ...(isPlainObject(boardMeta) ? { board: boardMeta } : {}),
  };
  const normalizedMeta = normalizePresetMeta(metaInput, {
    stringMetaFormat: "array",
  });
  return {
    tuning: copyOrEmpty(tuning),
    ...(normalizedMeta ? { meta: normalizedMeta } : {}),
  };
}
