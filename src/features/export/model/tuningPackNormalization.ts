import { isPlainObject } from "@shared/lib/object";
import { STR_MAX, STR_MIN } from "@shared/config/appDefaults";
import {
  isGermanicSpellingMarker,
  normalizeSpellingHint,
  renderNoteName,
} from "@domain/theory/notation";
import {
  TUNINGS,
  findSystemByEdo,
  getSystemLabel,
} from "@domain/theory/tuning";
import { pcToName, type Accidental } from "@domain/theory/tonalAdapter";
import i18n from "@shared/i18n";

const TEMPLATE_NOTES = ["E4", "B3", "G3", "D3"];

export type PackEditorMode = "create" | "edit";

export interface EditorPack {
  name: string;
  system: { edo: number };
  tuning: { strings: unknown[] };
  meta: Record<string, unknown>;
  spelling?: string;
}

export interface EditorPackLike {
  name?: unknown;
  system?: { edo?: unknown } | null;
  tuning?: { strings?: unknown } | null;
  meta?: Record<string, unknown> | null;
  spelling?: unknown;
}

export interface NoteOptionsForPack {
  noteOptions: string[];
  systemLabel: string;
}

const ACCIDENTALS: readonly Accidental[] = ["sharp", "flat"];

// Labels are translated when the template is built, not at import time
function templateStrings() {
  return TEMPLATE_NOTES.map((note, index) => ({
    label: i18n.t("editor.stringLabel", { number: index + 1 }),
    note,
  }));
}

export function pushUnique(
  list: string[],
  seen: Set<string>,
  value: unknown,
): void {
  if (typeof value !== "string") return;
  const normalized = value.trim();
  if (!normalized.length || seen.has(normalized)) return;
  seen.add(normalized);
  list.push(normalized);
}

export function clonePack<T>(pack: T): T | null {
  if (!pack) return null;
  if (typeof structuredClone === "function") {
    return structuredClone(pack);
  }
  return JSON.parse(JSON.stringify(pack)) as T;
}

export function getSeedSnapshot(
  pack: unknown,
  mode: PackEditorMode,
): EditorPack {
  const source = clonePack(pack);
  return mode === "create" ? buildTemplatePack(source) : ensurePack(source);
}

export function isTuningNoteNode({
  key,
  path,
}: {
  key: unknown;
  path: unknown;
}): boolean {
  if (key !== "note" || !Array.isArray(path)) return false;
  const segments: readonly unknown[] = path;
  if (segments.length < 3) return false;

  const last = segments[segments.length - 1];
  const prev = segments[segments.length - 2];
  const prev2 = segments[segments.length - 3];
  const prev3 = segments[segments.length - 4];

  if (last === "note") {
    return (
      prev2 === "strings" &&
      prev3 === "tuning" &&
      (typeof prev === "number" || prev === null)
    );
  }

  return segments.includes("tuning") && segments.includes("strings");
}

export function ensurePack(pack: unknown): EditorPack {
  const base: EditorPack = {
    name: "",
    system: { edo: 12 },
    tuning: { strings: [] },
    meta: {},
  };

  if (!isPlainObject(pack)) {
    return base;
  }

  const name = typeof pack.name === "string" ? pack.name : "";

  const packSystem = isPlainObject(pack.system) ? pack.system : undefined;
  const packTuning = isPlainObject(pack.tuning) ? pack.tuning : undefined;

  const edo = Number(packSystem?.edo);
  const system = Number.isFinite(edo) && edo > 0 ? { edo } : { edo: 12 };

  const strings: unknown[] = Array.isArray(packTuning?.strings)
    ? packTuning.strings
    : [];

  const meta = isPlainObject(pack.meta) ? pack.meta : {};
  const spelling = normalizeSpellingHint(pack.spelling);

  const normalized: EditorPack = {
    name,
    system,
    tuning: { strings },
    meta,
  };

  if (spelling) {
    normalized.spelling = spelling;
  }

  return normalized;
}

export function buildTemplatePack(pack: unknown): EditorPack {
  const base = ensurePack(pack);
  const edo = Number(base?.system?.edo);
  const normalizedEdo = Number.isFinite(edo) ? Math.max(12, edo) : 12;

  const strings = Array.isArray(base?.tuning?.strings)
    ? base.tuning.strings.slice(0, STR_MAX)
    : [];

  const seededStrings = strings.length >= STR_MIN ? strings : templateStrings();
  const meta = isPlainObject(base?.meta) ? base.meta : {};

  const next: EditorPack = {
    name: base?.name?.trim?.() || i18n.t("editor.newPackName"),
    system: { edo: normalizedEdo },
    tuning: { strings: seededStrings },
    meta,
  };

  const spelling = normalizeSpellingHint(base?.spelling);
  if (spelling) {
    next.spelling = spelling;
  }

  return next;
}

export function buildNoteOptionsForPack(
  pack: EditorPackLike | null | undefined,
): NoteOptionsForPack {
  const strings: unknown[] = Array.isArray(pack?.tuning?.strings)
    ? pack.tuning.strings
    : [];
  const edo = Number(pack?.system?.edo);
  const metaSystemId =
    typeof pack?.meta?.systemId === "string" ? pack.meta.systemId : null;
  const systemMatch = findSystemByEdo(TUNINGS, edo, metaSystemId);
  const system = systemMatch?.system ?? null;
  const useGermanNotation = isGermanicSpellingMarker(pack?.spelling);
  const noteNaming = useGermanNotation ? "german" : "english";
  const seen = new Set<string>();
  const options: string[] = [];

  const divisions = system?.divisions ?? edo;
  if (Number.isInteger(divisions) && divisions > 0) {
    for (let pc = 0; pc < divisions; pc += 1) {
      for (const accidental of ACCIDENTALS) {
        pushUnique(
          options,
          seen,
          renderNoteName(pcToName(pc, divisions, accidental), noteNaming),
        );
      }
    }
  }

  strings.forEach((entry) => {
    pushUnique(options, seen, isPlainObject(entry) ? entry.note : undefined);
  });

  const systemLabel = getSystemLabel({
    match: systemMatch,
    edo,
    metaSystemId,
  });

  return { noteOptions: options, systemLabel };
}

export function togglePackSpelling(
  pack: unknown,
  defaultSpelling = "de-h/b",
): Record<string, unknown> {
  const base: Record<string, unknown> = isPlainObject(pack) ? { ...pack } : {};
  const activeSpelling = normalizeSpellingHint(base.spelling);
  if (activeSpelling) {
    delete base.spelling;
    return base;
  }

  base.spelling = normalizeSpellingHint(defaultSpelling) || "de-h/b";
  return base;
}
