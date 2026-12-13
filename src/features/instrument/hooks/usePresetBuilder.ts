import { useMemo } from "react";
import {
  normalizePresetMeta,
  type NormalizePresetMetaOptions,
} from "@domain/meta/meta";
import { normalizeIntlNoteName } from "@domain/theory/notation";
import { isGermanicSpellingMarker } from "@domain/theory/notation";
import { isPlainObject } from "@shared/lib/object";
import { isReadonlyArray } from "@shared/lib/isReadonlyArray";
import type { CustomTuningPack } from "@features/instrument/store/useInstrumentWorkflowStore";

export type PresetMeta = NonNullable<ReturnType<typeof normalizePresetMeta>>;
export type PresetMap = Record<string, string[]>;
export type PresetMetaMap = Record<string, PresetMeta | null>;
export type StringMetaFormat = NonNullable<
  NormalizePresetMetaOptions["stringMetaFormat"]
>;

export type CoerceTuningOptions = { translateGerman?: boolean };

export type PresetBuilderInput = {
  factory: string[] | null;
  saved: string[] | null;
  savedMeta: unknown;
  catalogPresets: Readonly<Record<string, unknown>> | null | undefined;
  catalogMeta: Readonly<Record<string, unknown>> | null | undefined;
  customPacks?: readonly CustomTuningPack[] | null;
  stringMetaFormat?: StringMetaFormat;
};

export type PresetBuilderResult = {
  presetMap: PresetMap;
  presetMetaMap: PresetMetaMap;
  presetNames: string[];
};

function normalizeNoteName(note: string, translateGerman: boolean): string {
  const normalized = normalizeIntlNoteName(note, { translateGerman });
  return typeof normalized === "string" ? normalized : note;
}

function isGermanicPresetSpelling(value: unknown): boolean {
  if (!isPlainObject(value)) return false;
  const meta = isPlainObject(value.meta) ? value.meta : undefined;
  const rawHints = [
    value.spelling,
    value.noteNaming,
    value.naming,
    value.notation,
    meta?.spelling,
    meta?.noteNaming,
  ];
  for (const hint of rawHints) {
    if (isGermanicSpellingMarker(hint)) return true;
  }
  return false;
}

export function coerceTuningArray(
  strings: unknown,
  options: CoerceTuningOptions = {},
): string[] | null {
  const { translateGerman = false } = options;
  if (!Array.isArray(strings)) return null;
  const out = strings
    .map((entry) => {
      if (typeof entry === "string")
        return normalizeNoteName(entry, translateGerman);
      if (typeof entry === "number" && Number.isFinite(entry))
        return String(entry);
      if (isPlainObject(entry)) {
        if (typeof entry.note === "string") {
          return normalizeNoteName(entry.note, translateGerman);
        }
        if (typeof entry.midi === "number" && Number.isFinite(entry.midi)) {
          return String(entry.midi);
        }
      }
      return null;
    })
    .filter((note): note is string => Boolean(note));
  return out.length ? out : null;
}

export function coerceAnyTuning(
  value: unknown,
  options: CoerceTuningOptions = {},
): string[] | null {
  if (Array.isArray(value)) return coerceTuningArray(value, options);
  if (isPlainObject(value)) {
    const translateGerman =
      typeof options.translateGerman === "boolean"
        ? options.translateGerman
        : isGermanicPresetSpelling(value);
    const tuning = isPlainObject(value.tuning) ? value.tuning : undefined;
    return coerceTuningArray(tuning?.strings, { translateGerman });
  }
  return null;
}

function normalizeMeta(
  meta: unknown,
  format: StringMetaFormat,
): PresetMeta | null {
  return normalizePresetMeta(meta, { stringMetaFormat: format }) || null;
}

export function usePresetBuilder({
  factory,
  saved,
  savedMeta,
  catalogPresets,
  catalogMeta,
  customPacks,
  stringMetaFormat = "map",
}: PresetBuilderInput): PresetBuilderResult {
  return useMemo(() => {
    const presetMap: PresetMap = {};
    const presetMetaMap: PresetMetaMap = {};

    if (Array.isArray(factory) && factory.length) {
      presetMap["Factory default"] = factory;
      presetMetaMap["Factory default"] = null;
    }

    if (Array.isArray(saved) && saved.length) {
      presetMap["Saved default"] = saved;
      presetMetaMap["Saved default"] = normalizeMeta(
        savedMeta,
        stringMetaFormat,
      );
    }

    const catalogEntries = Object.entries(catalogPresets || {});
    for (const [name, value] of catalogEntries) {
      if (name in presetMap) continue;
      const tuning = coerceAnyTuning(value);
      if (!tuning?.length) continue;
      presetMap[name] = tuning;
      presetMetaMap[name] = normalizeMeta(
        catalogMeta ? catalogMeta[name] : null,
        stringMetaFormat,
      );
    }

    const customs = isReadonlyArray<CustomTuningPack>(customPacks)
      ? customPacks
      : [];
    for (const pack of customs) {
      const name = typeof pack?.name === "string" ? pack.name : null;
      if (!name || name in presetMap) continue;
      const tuning = coerceAnyTuning(pack);
      if (!tuning?.length) continue;
      presetMap[name] = tuning;
      presetMetaMap[name] = normalizeMeta(pack?.meta, stringMetaFormat);
    }

    return {
      presetMap,
      presetMetaMap,
      presetNames: Object.keys(presetMap),
    };
  }, [
    factory,
    saved,
    savedMeta,
    catalogPresets,
    catalogMeta,
    customPacks,
    stringMetaFormat,
  ]);
}
