import { matchesPack } from "@domain/presets/packIdentity";
import { isPlainObject } from "@shared/lib/object";
import { isReadonlyArray } from "@shared/lib/isReadonlyArray";
import type { CustomTuningPack } from "@features/instrument/store/useInstrumentWorkflowStore";

const RESERVED_PRESET_NAMES = new Set(["Factory default", "Saved default"]);

export function omitReservedPresetNames<V>(
  map: Readonly<Record<string, V>> | null | undefined,
): Record<string, V> {
  const out: Record<string, V> = {};
  for (const [name, value] of Object.entries(map || {})) {
    if (RESERVED_PRESET_NAMES.has(name)) continue;
    out[name] = value;
  }
  return out;
}

export function areTuningsEqual(a: unknown, b: unknown): boolean {
  if (!Array.isArray(a) || !Array.isArray(b)) return false;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

// A value only constrains the match when both sides are finite numbers.
function finiteMismatch(a: number, b: number): boolean {
  return Number.isFinite(a) && Number.isFinite(b) && a !== b;
}

// Custom packs usable with the current instrument (same EDO and string count).
export function filterCompatibleCustoms(
  customTunings: readonly CustomTuningPack[] | null | undefined,
  currentEdo: unknown,
  currentStrings: unknown,
): CustomTuningPack[] {
  if (
    !isReadonlyArray<CustomTuningPack>(customTunings) ||
    !customTunings.length
  )
    return [];
  const edo = Number(currentEdo);
  const stringCount = Number(currentStrings);
  return customTunings.filter(
    (t) =>
      isPlainObject(t) &&
      Array.isArray(t.tuning?.strings) &&
      !finiteMismatch(t.tuning.strings.length, stringCount) &&
      !finiteMismatch(Number(t.system?.edo), edo),
  );
}

export function findPackByName<T>(packs: readonly T[], name: string): T | null {
  return packs.find((p) => matchesPack(p, { name })) ?? null;
}
