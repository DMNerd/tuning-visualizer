import { hasGermanNoteName } from "@domain/theory/notation";
import { isPlainObject } from "@shared/lib/object";
import { trimmedString } from "@shared/lib/strings";
import type { TuningString } from "@features/export/model/tuningIO";
import type { CustomTuningPack } from "@features/instrument/store/useInstrumentWorkflowStore";

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function flattenOnce(arr: unknown[]): unknown[] {
  if (!Array.isArray(arr)) return arr;
  return arr.some(Array.isArray) ? arr.flat() : arr;
}

const LEGACY_STRING_KEYS = [
  "strings",
  "tuning",
  "notes",
  "tokens",
  "pitches",
  "values",
] as const;

function findLegacyStringSource(value: unknown): unknown[] | null {
  if (Array.isArray(value)) return flattenOnce(value);
  if (!isPlainObject(value)) return null;

  const tuning = value.tuning;
  if (Array.isArray(tuning)) return flattenOnce(tuning);
  if (isPlainObject(tuning) && Array.isArray(tuning.strings)) {
    return flattenOnce(tuning.strings);
  }

  for (const key of LEGACY_STRING_KEYS) {
    const candidate = value[key];
    if (Array.isArray(candidate)) return flattenOnce(candidate);
  }

  for (const wrapper of ["data", "payload"]) {
    const inner = value[wrapper];
    const resolved = inner ? findLegacyStringSource(inner) : null;
    if (resolved) return resolved;
  }
  return null;
}

// Older exports named the note field differently; first non-empty wins.
const LEGACY_NOTE_KEYS = ["note", "token", "pitch", "value"] as const;

function normalizeLegacyObjectEntry(
  entry: Record<string, unknown>,
): TuningString | null {
  const normalized: TuningString = {};
  if (typeof entry.label === "string") normalized.label = entry.label;
  const note = LEGACY_NOTE_KEYS.map((k) => trimmedString(entry[k])).find(
    Boolean,
  );
  if (note) normalized.note = note;
  if (isFiniteNumber(entry.midi)) normalized.midi = entry.midi;
  if (isFiniteNumber(entry.startFret)) normalized.startFret = entry.startFret;
  if (typeof entry.greyBefore === "boolean") {
    normalized.greyBefore = entry.greyBefore;
  }
  return note || "midi" in normalized ? normalized : null;
}

function normalizeLegacyStringEntry(entry: unknown): TuningString | null {
  if (isPlainObject(entry)) return normalizeLegacyObjectEntry(entry);
  const note = trimmedString(entry);
  if (note) return { note };
  if (isFiniteNumber(entry)) return { midi: entry };
  return null;
}

function normalizeLegacyStrings(value: unknown): TuningString[] | null {
  const source = findLegacyStringSource(value);
  if (!Array.isArray(source) || !source.length) return null;
  const normalized = source
    .map(normalizeLegacyStringEntry)
    .filter((entry): entry is TuningString => Boolean(entry));
  return normalized.length ? normalized : null;
}

function resolveLegacyEdo(pack: Record<string, unknown>): number | null {
  const system = isPlainObject(pack.system) ? pack.system : undefined;
  for (const candidate of [system?.edo, pack.edo]) {
    const edo = Number(candidate);
    if (Number.isFinite(edo) && edo > 0) return Math.trunc(edo);
  }
  return null;
}

// Older versions saved packs made with German naming on without saying so.
// Marks them, so that "B" is read as B flat. Returns the same reference when
// the pack has a spelling or no German names.
export function markGermanPack<T extends CustomTuningPack>(pack: T): T {
  const strings = isPlainObject(pack.tuning) ? pack.tuning.strings : null;
  if (trimmedString(pack.spelling) || !Array.isArray(strings)) return pack;
  const notes = strings.map((entry: unknown) =>
    isPlainObject(entry) ? entry.note : entry,
  );
  return hasGermanNoteName(notes) ? { ...pack, spelling: "de-h/b" } : pack;
}

// Upgrades a persisted custom-tuning pack from older export formats (version
// field, bare string/number tuning arrays, top-level edo). Returns the same
// reference when nothing needed changing.
export function upgradeLegacyPack(pack: CustomTuningPack): CustomTuningPack {
  if (!isPlainObject(pack)) return pack;

  let changed = false;
  const next: Record<string, unknown> = { ...pack };

  if ("version" in next) {
    delete next.version;
    changed = true;
  }

  const existingStrings =
    isPlainObject(next.tuning) && Array.isArray(next.tuning.strings)
      ? (next.tuning.strings as unknown[])
      : null;
  const needsStringUpgrade =
    !existingStrings || existingStrings.some((entry) => !isPlainObject(entry));
  if (needsStringUpgrade) {
    const normalized = normalizeLegacyStrings(
      existingStrings ? { strings: existingStrings } : next,
    );
    if (normalized) {
      next.tuning = { strings: normalized };
      changed = true;
    }
  }

  const edo = resolveLegacyEdo(next);
  if (edo != null && (!isPlainObject(next.system) || next.system.edo !== edo)) {
    next.system = { edo };
    changed = true;
  }

  return markGermanPack(changed ? (next as CustomTuningPack) : pack);
}
